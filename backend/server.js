const dns = require("dns");
const path = require("path");

if (!process.env.VERCEL) {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const multer = require("multer");
const crypto = require("crypto");
const { rateLimit } = require("express-rate-limit");
const { OAuth2Client } = require("google-auth-library");

const googleClient = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID
);

const connectDB = require("./config/db");
const cloudinary = require("./config/cloudinary");

const User = require("./models/User");
const Expense = require("./models/Expense");
const Admin = require("./models/Admin");
const Activity = require("./models/Activity");
const Announcement = require("./models/Announcement");
const StudentAnnouncementRead = require("./models/StudentAnnouncementRead");
const Goal = require("./models/Goal");
const Receipt = require("./models/Receipt");
const Feedback = require("./models/Feedback");
const ContactMessage = require("./models/ContactMessage");

const sendWelcomeEmail = require("./utils/sendEmail");
const sendOtpEmail = require("./utils/sendOtpEmail");

const authMiddleware = require("./middleware/authMiddleware");
const adminAuthMiddleware = require("./middleware/adminAuthMiddleware");
const aiRoutes = require("./routes/aiRoutes");

const app = express();
const PORT = process.env.PORT || 5001;

app.set("trust proxy", 1);

// ==========================================
// CORS CONFIGURATION
// ==========================================

app.use((req, res, next) => {
  const allowedOrigins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    process.env.FRONTEND_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
  ].filter(Boolean);

  const origin = req.headers.origin;

  if (
    origin &&
    (allowedOrigins.includes(origin) || origin.endsWith(".vercel.app"))
  ) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }

  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, PATCH, DELETE, OPTIONS"
  );

  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});


// ==========================================
// BASIC MIDDLEWARE
// ==========================================

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.url}`);
  next();
});

let initPromise = null;

const ensureInitialized = () => {
  if (!initPromise) {
    initPromise = (async () => {
      await connectDB();
      await initializeAdmin();
    })().catch((error) => {
      initPromise = null;
      throw error;
    });
  }

  return initPromise;
};

app.use(async (req, res, next) => {
  try {
    await ensureInitialized();
    next();
  } catch (error) {
    console.error("Server initialization error:", error);
    res.status(500).json({
      success: false,
      message: "Database connection failed.",
    });
  }
});


// ==========================================
// ENVIRONMENT VALIDATION
// ==========================================

if (!process.env.MONGO_URI) {
  throw new Error("MONGO_URI is missing from backend .env");
}

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is missing from backend .env");
}

if (
  !process.env.CLOUDINARY_CLOUD_NAME ||
  !process.env.CLOUDINARY_API_KEY ||
  !process.env.CLOUDINARY_API_SECRET
) {
  throw new Error("Cloudinary environment variables are missing.");
}


// ==========================================
// MULTER CONFIGURATION
// ==========================================

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      return cb(
        new Error("Only JPG, PNG and WEBP images are allowed.")
      );
    }

    cb(null, true);
  },
});


// ==========================================
// CLOUDINARY UPLOAD HELPER
// ==========================================

const uploadToCloudinary = (fileBuffer) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "spendwise/receipts",
        resource_type: "image",
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        resolve(result);
      }
    );

    stream.end(fileBuffer);
  });
};


// ==========================================
// CLOUDINARY DELETE HELPER
// ==========================================

const deleteFromCloudinary = async (publicId) => {
  if (!publicId) return null;

  return cloudinary.uploader.destroy(publicId, {
    resource_type: "image",
  });
};


// ==========================================
// TEST ROUTE
// ==========================================

app.get("/api/test", (req, res) => {
  res.status(200).json({
    success: true,
    message: "SpendWise Student backend is running.",
  });
});


// ==========================================
// STUDENT REGISTRATION
// ==========================================

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
    });

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "90d" }
    );

    // Send welcome email without blocking registration
    sendWelcomeEmail(user.name, user.email).catch((error) => {
      console.error("Welcome email failed:", error.message);
    });

    return res.status(201).json({
      success: true,
      message: "Registration successful.",
      token,
      user: {
        id: user._id,
        _id: user._id,
        name: user.name,
        email: user.email,
        monthlyIncome: user.monthlyIncome || 0,
        profileImage: user.profileImage || "",
        savingsGoal: user.savingsGoal || 0,
        coins: user.coins || 0,
      },
    });
  } catch (error) {
    console.error("Student registration error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This email is already registered.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to register student.",
    });
  }
});

// ==========================================
// STUDENT LOGIN
// ==========================================

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Authentication configuration is missing.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail,
    });

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "90d" }
    );

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      user: {
        id: user._id,
        _id: user._id,
        name: user.name,
        email: user.email,
        monthlyIncome: user.monthlyIncome || 0,
        profileImage: user.profileImage || "",
        savingsGoal: user.savingsGoal || 0,
        coins: user.coins || 0,
      },
    });
  } catch (error) {
    console.error("Student login error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to login.",
    });
  }
});


// ==========================================
// GOOGLE AUTHENTICATION
// ==========================================

app.post("/api/auth/google", async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({
        success: false,
        message: "Google credential is required.",
      });
    }

    if (!process.env.GOOGLE_CLIENT_ID) {
      return res.status(500).json({
        success: false,
        message: "Google authentication is not configured.",
      });
    }

    // Verify Google ID token
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (!payload || !payload.email || !payload.email_verified) {
      return res.status(401).json({
        success: false,
        message: "Google email verification failed.",
      });
    }

    const googleId = payload.sub;
    const email = payload.email.trim().toLowerCase();
    const name = payload.name || email.split("@")[0];
    const profileImage = payload.picture || "";

    // Find existing account
    let user = await User.findOne({ email });
    let isNewUser = false;

    if (user) {
      // Prevent linking a different Google account
      if (user.googleId && user.googleId !== googleId) {
        return res.status(409).json({
          success: false,
          message: "This email is linked to another Google account.",
        });
      }

      // Link verified Google account
      if (!user.googleId) {
        user.googleId = googleId;
      }

      if (!user.profileImage && profileImage) {
        user.profileImage = profileImage;
      }

      await user.save();

    } else {
      // Create new Google user
      user = await User.create({
        name,
        email,
        googleId,
        profileImage,
      });

      isNewUser = true;
    }

    // Send welcome email only to newly registered users
    if (isNewUser) {
      sendWelcomeEmail(user.name, user.email).catch((error) => {
        console.error("Google welcome email failed:", error.message);
      });
    }

    // Generate existing SpendWise JWT
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "90d" }
    );

    return res.status(200).json({
      success: true,
      message: "Google authentication successful.",
      token,
      user: {
        id: user._id,
        _id: user._id,
        name: user.name,
        email: user.email,
        monthlyIncome: user.monthlyIncome || 0,
        profileImage: user.profileImage || "",
        savingsGoal: user.savingsGoal || 0,
        coins: user.coins || 0,
      },
    });

  } catch (error) {
    console.error("Google authentication error:", error);

    return res.status(401).json({
      success: false,
      message: "Google authentication failed.",
    });
  }
});
// ==========================================
// FORGOT PASSWORD - RATE LIMITERS
// ==========================================

const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 3,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many OTP requests. Please try again later.",
  },
});

const verifyOtpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many verification attempts. Please try later.",
  },
});

const resetPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

const generateOtpHash = (email, otp) => {
  return crypto
    .createHmac("sha256", process.env.JWT_SECRET)
    .update(`${email}:${otp}`)
    .digest("hex");
};


// ==========================================
// 1. SEND PASSWORD RESET OTP
// ==========================================

app.post(
  "/api/auth/forgot-password",
  forgotPasswordLimiter,
  async (req, res) => {
    try {
      const { email } = req.body;

      if (typeof email !== "string" || !email.trim()) {
        return res.status(400).json({
          success: false,
          message: "Valid email is required.",
        });
      }

      if (!process.env.JWT_SECRET) {
        return res.status(500).json({
          success: false,
          message: "Server authentication configuration is missing.",
        });
      }

      const normalizedEmail = email.trim().toLowerCase();

      const user = await User.findOne({
        email: normalizedEmail,
      });

      // Do not reveal whether an email is registered.
      if (!user) {
        return res.status(200).json({
          success: true,
          message: "If your account exists, an OTP will be sent to your email.",
        });
      }

      const otp = crypto.randomInt(100000, 1000000).toString();

      user.resetPasswordOtpHash = generateOtpHash(
        normalizedEmail,
        otp
      );

      user.resetPasswordOtpExpiresAt = new Date(
        Date.now() + 10 * 60 * 1000
      );

      user.resetPasswordOtpAttempts = 0;
      user.resetPasswordVerifiedUntil = undefined;

      await user.save();

      const emailSent = await sendOtpEmail(
        normalizedEmail,
        otp
      );

      if (!emailSent) {
        user.resetPasswordOtpHash = undefined;
        user.resetPasswordOtpExpiresAt = undefined;
        await user.save();
      }

      return res.status(200).json({
        success: true,
        message: "If your account exists, an OTP will be sent to your email.",
      });

    } catch (error) {
      console.error("Forgot password error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to process password reset request.",
      });
    }
  }
);


// ==========================================
// 2. VERIFY PASSWORD RESET OTP
// ==========================================

app.post(
  "/api/auth/verify-otp",
  verifyOtpLimiter,
  async (req, res) => {
    try {
      const { email, otp } = req.body;

      if (
        typeof email !== "string" ||
        typeof otp !== "string" ||
        !/^\d{6}$/.test(otp)
      ) {
        return res.status(400).json({
          success: false,
          message: "Valid email and 6-digit OTP are required.",
        });
      }

      const normalizedEmail = email.trim().toLowerCase();

      const user = await User.findOne({
        email: normalizedEmail,
      }).select(
        "+resetPasswordOtpHash +resetPasswordOtpExpiresAt +resetPasswordOtpAttempts"
      );

      if (
        !user ||
        !user.resetPasswordOtpHash ||
        !user.resetPasswordOtpExpiresAt
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid or expired OTP.",
        });
      }

      if (user.resetPasswordOtpExpiresAt.getTime() < Date.now()) {
        user.resetPasswordOtpHash = undefined;
        user.resetPasswordOtpExpiresAt = undefined;
        user.resetPasswordOtpAttempts = 0;
        await user.save();

        return res.status(400).json({
          success: false,
          message: "OTP has expired. Please request a new OTP.",
        });
      }

      if (user.resetPasswordOtpAttempts >= 5) {
        return res.status(429).json({
          success: false,
          message: "Maximum OTP attempts reached. Request a new OTP.",
        });
      }

      const submittedHash = generateOtpHash(
        normalizedEmail,
        otp
      );

      const isValid = crypto.timingSafeEqual(
        Buffer.from(user.resetPasswordOtpHash, "hex"),
        Buffer.from(submittedHash, "hex")
      );

      if (!isValid) {
        user.resetPasswordOtpAttempts += 1;
        await user.save();

        return res.status(400).json({
          success: false,
          message: "Incorrect OTP.",
        });
      }

      user.resetPasswordOtpHash = undefined;
      user.resetPasswordOtpExpiresAt = undefined;
      user.resetPasswordOtpAttempts = 0;

      const resetToken = crypto.randomBytes(32).toString("hex");

       user.resetPasswordTokenHash = crypto
       .createHash("sha256")
       .update(resetToken)
       .digest("hex");

      user.resetPasswordVerifiedUntil = new Date(
       Date.now() + 10 * 60 * 1000
);

await user.save();

return res.status(200).json({
  success: true,
  message: "OTP verified successfully.",
  resetToken,
});

    } catch (error) {
      console.error("OTP verification error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to verify OTP.",
      });
    }
  }
);


// ==========================================
// 3. RESET PASSWORD
// ==========================================

// ==========================================
// 3. RESET PASSWORD
// ==========================================

app.post(
  "/api/auth/reset-password",
  resetPasswordLimiter,
  async (req, res) => {
    try {
      const { email, newPassword, resetToken } = req.body;

      if (
        typeof email !== "string" ||
        typeof newPassword !== "string" ||
        typeof resetToken !== "string"
      ) {
        return res.status(400).json({
          success: false,
          message: "Email, new password and reset token are required.",
        });
      }

      if (newPassword.length < 8) {
        return res.status(400).json({
          success: false,
          message: "Password must contain at least 8 characters.",
        });
      }

      const normalizedEmail = email.trim().toLowerCase();

      const user = await User.findOne({
        email: normalizedEmail,
      }).select(
        "+resetPasswordVerifiedUntil +resetPasswordTokenHash"
      );

      if (
        !user ||
        !user.resetPasswordVerifiedUntil ||
        !user.resetPasswordTokenHash ||
        user.resetPasswordVerifiedUntil.getTime() < Date.now()
      ) {
        return res.status(400).json({
          success: false,
          message: "Verification expired. Please verify OTP again.",
        });
      }

      const submittedTokenHash = crypto
        .createHash("sha256")
        .update(resetToken)
        .digest("hex");

      const storedTokenHash = user.resetPasswordTokenHash;

      const isValidToken =
        /^[a-f0-9]{64}$/i.test(storedTokenHash) &&
        crypto.timingSafeEqual(
          Buffer.from(storedTokenHash, "hex"),
          Buffer.from(submittedTokenHash, "hex")
        );

      if (!isValidToken) {
        return res.status(401).json({
          success: false,
          message: "Invalid reset token.",
        });
      }

      // Update password - bcrypt hashing runs automatically
      user.password = newPassword;
      user.resetPasswordTokenHash = undefined;
      user.resetPasswordVerifiedUntil = undefined;

      await user.save();

      return res.status(200).json({
        success: true,
        message: "Password reset successfully. Please login.",
      });

    } catch (error) {
      console.error("Password reset error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to reset password.",
      });
    }
  }
);

// ==========================================
// GET CURRENT MONTH RANGE (INDIA TIME)
// ==========================================

const getCurrentMonthRangeIndia = () => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());

  const year = Number(
    parts.find((part) => part.type === "year").value
  );

  const month = Number(
    parts.find((part) => part.type === "month").value
  );

  const indiaOffset = 5.5 * 60 * 60 * 1000;

  const start = new Date(
    Date.UTC(year, month - 1, 1) - indiaOffset
  );

  const end = new Date(
    Date.UTC(year, month, 1) - indiaOffset
  );

  return { start, end };
};


// ==========================================
// GET STUDENT FINANCIAL DATA
// ==========================================

app.get(
  "/api/user/financial-data",
  authMiddleware,
  async (req, res) => {
    try {
      const user = await User.findById(req.userId).select(
        "-password"
      );

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "Student not found.",
        });
      }

      const expenses = await Expense.find({
        userId: req.userId,
      });

      const totalExpenses = expenses.reduce(
        (total, expense) =>
          total + Number(expense.amount || 0),
        0
      );

      const { start, end } = getCurrentMonthRangeIndia();

      const monthlyExpenses = expenses
        .filter((expense) => {
          const expenseDate = new Date(expense.date);

          return expenseDate >= start && expenseDate < end;
        })
        .reduce(
          (total, expense) =>
            total + Number(expense.amount || 0),
          0
        );

      const monthlyIncome = Number(user.monthlyIncome) || 0;

      const currentSavings = Math.max(
        monthlyIncome - monthlyExpenses,
        0
      );

      return res.status(200).json({
        success: true,
      
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          profileImage: user.profileImage || "",
        },
      
        financialData: {
          monthlyIncome,
          incomeSource:
            user.incomeSource || "Parents / Family",
          savingsGoal: Number(user.savingsGoal) || 0,
          totalExpenses,
          monthlyExpenses,
          currentSavings,
          coins: Number(user.coins) || 0,
          streak: Number(user.streak) || 0,
          badges: Array.isArray(user.badges)
            ? user.badges
            : [],
          completedChallenges: Array.isArray(
            user.completedChallenges
          )
            ? user.completedChallenges
            : [],
          lastActivityDate: user.lastActivityDate || null,
        },
      });
    } catch (error) {
      console.error("Get financial data error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch financial data.",
      });
    }
  }
);


// ==========================================
// UPDATE STUDENT FINANCIAL DATA
// ==========================================

app.put(
  "/api/user/financial-data",
  authMiddleware,
  async (req, res) => {
    try {
      const allowedNumericFields = [
        "monthlyIncome",
        "savingsGoal",
        "coins",
        "streak",
      ];

      const updates = {};

      for (const field of allowedNumericFields) {
        if (req.body[field] !== undefined) {
          const value = Number(req.body[field]);

          if (
            !Number.isFinite(value) ||
            value < 0 ||
            (field === "streak" && !Number.isInteger(value)) ||
            (field === "coins" && !Number.isInteger(value))
          ) {
            return res.status(400).json({
              success: false,
              message: `Invalid ${field}.`,
            });
          }

          updates[field] = value;
        }
      }

      if (req.body.incomeSource !== undefined) {
        const allowedSources = [
          "Parents / Family",
          "Part-time Work",
          "Scholarship",
          "Gift",
        ];

        if (!allowedSources.includes(req.body.incomeSource)) {
          return res.status(400).json({
            success: false,
            message: "Invalid income source.",
          });
        }

        updates.incomeSource = req.body.incomeSource;
      }

      if (req.body.badges !== undefined) {
        if (
          !Array.isArray(req.body.badges) ||
          !req.body.badges.every(
            (badge) => typeof badge === "string"
          )
        ) {
          return res.status(400).json({
            success: false,
            message: "Invalid badges data.",
          });
        }

        updates.badges = req.body.badges;
      }

      if (req.body.completedChallenges !== undefined) {
        if (
          !Array.isArray(req.body.completedChallenges) ||
          !req.body.completedChallenges.every(
            (challenge) => typeof challenge === "string"
          )
        ) {
          return res.status(400).json({
            success: false,
            message: "Invalid completed challenges data.",
          });
        }

        updates.completedChallenges =
          req.body.completedChallenges;
      }

      if (req.body.lastActivityDate !== undefined) {
        const value = req.body.lastActivityDate;

        if (value !== null && typeof value !== "string") {
          return res.status(400).json({
            success: false,
            message: "Invalid last activity date.",
          });
        }

        if (
          typeof value === "string" &&
          value.trim() !== "" &&
          Number.isNaN(new Date(value).getTime())
        ) {
          return res.status(400).json({
            success: false,
            message: "Invalid last activity date.",
          });
        }

        updates.lastActivityDate = value;
      }

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({
          success: false,
          message: "No valid financial data was provided.",
        });
      }

      const user = await User.findByIdAndUpdate(
        req.userId,
        { $set: updates },
        {
          new: true,
          runValidators: true,
        }
      ).select("-password");

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "Student not found.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Financial data updated successfully.",
        financialData: {
          monthlyIncome: Number(user.monthlyIncome) || 0,
          incomeSource:
            user.incomeSource || "Parents / Family",
          savingsGoal: Number(user.savingsGoal) || 0,
          coins: Number(user.coins) || 0,
          streak: Number(user.streak) || 0,
          badges: user.badges || [],
          completedChallenges: user.completedChallenges || [],
          lastActivityDate: user.lastActivityDate || null,
        },
      });
    } catch (error) {
      console.error("Update financial data error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update financial data.",
      });
    }
  }
);


// ==========================================
// UPDATE STUDENT PROFILE
// ==========================================

app.put(
  "/api/user/profile",
  authMiddleware,
  async (req, res) => {
    try {
      const { name } = req.body;

      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "A valid name is required.",
        });
      }

      const user = await User.findByIdAndUpdate(
        req.userId,
        {
          $set: {
            name: name.trim(),
          },
        },
        {
          new: true,
          runValidators: true,
        }
      ).select("-password");

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "Student not found.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Profile updated successfully.",
        user: {
          id: user._id,
          _id: user._id,
          name: user.name,
          email: user.email,
        },
      });
    } catch (error) {
      console.error("Update profile error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update profile.",
      });
    }
  }
);
// ==========================================
// EXPENSE APIs
// ==========================================


// ADD EXPENSE
// ==========================================

app.post("/api/expenses", authMiddleware, async (req, res) => {
  try {
    const { category, amount, description, date } = req.body;

    const expenseAmount = Number(amount);

    if (
      typeof category !== "string" ||
      !category.trim() ||
      !Number.isFinite(expenseAmount) ||
      expenseAmount <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid category and amount are required.",
      });
    }

    if (date && Number.isNaN(new Date(date).getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid expense date.",
      });
    }

    const expense = await Expense.create({
      userId: req.userId,
      category: category.trim(),
      amount: expenseAmount,
      description:
        typeof description === "string"
          ? description.trim()
          : "",
      date: date ? new Date(date) : new Date(),
    });

    return res.status(201).json({
      success: true,
      message: "Expense added successfully.",
      expense,
    });
  } catch (error) {
    console.error("Add expense error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to add expense.",
    });
  }
});


// GET EXPENSES
// ==========================================

app.get("/api/expenses", authMiddleware, async (req, res) => {
  try {
    const expenses = await Expense.find({
      userId: req.userId,
    }).sort({
      date: -1,
      createdAt: -1,
    });

    const totalExpenses = expenses.reduce(
      (total, expense) => total + Number(expense.amount || 0),
      0
    );

    return res.status(200).json({
      success: true,
      count: expenses.length,
      totalExpenses,
      expenses,
    });
  } catch (error) {
    console.error("Get expenses error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch expenses.",
    });
  }
});


// UPDATE EXPENSE
// ==========================================

app.put(
  "/api/expenses/:id",
  authMiddleware,
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid expense ID.",
        });
      }

      const updates = {};

      if (req.body.category !== undefined) {
        if (
          typeof req.body.category !== "string" ||
          !req.body.category.trim()
        ) {
          return res.status(400).json({
            success: false,
            message: "Invalid expense category.",
          });
        }

        updates.category = req.body.category.trim();
      }

      if (req.body.amount !== undefined) {
        const amount = Number(req.body.amount);

        if (!Number.isFinite(amount) || amount <= 0) {
          return res.status(400).json({
            success: false,
            message: "Invalid expense amount.",
          });
        }

        updates.amount = amount;
      }

      if (req.body.description !== undefined) {
        updates.description =
          typeof req.body.description === "string"
            ? req.body.description.trim()
            : "";
      }

      if (req.body.date !== undefined) {
        const parsedDate = new Date(req.body.date);

        if (Number.isNaN(parsedDate.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid expense date.",
          });
        }

        updates.date = parsedDate;
      }

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({
          success: false,
          message: "No valid expense changes provided.",
        });
      }

      const expense = await Expense.findOneAndUpdate(
        {
          _id: id,
          userId: req.userId,
        },
        { $set: updates },
        {
          new: true,
          runValidators: true,
        }
      );

      if (!expense) {
        return res.status(404).json({
          success: false,
          message: "Expense not found.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Expense updated successfully.",
        expense,
      });
    } catch (error) {
      console.error("Update expense error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update expense.",
      });
    }
  }
);


// DELETE EXPENSE
// ==========================================

app.delete(
  "/api/expenses/:id",
  authMiddleware,
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid expense ID.",
        });
      }

      const expense = await Expense.findOneAndDelete({
        _id: id,
        userId: req.userId,
      });

      if (!expense) {
        return res.status(404).json({
          success: false,
          message: "Expense not found.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Expense deleted successfully.",
        expense,
      });
    } catch (error) {
      console.error("Delete expense error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to delete expense.",
      });
    }
  }
);


// ==========================================
// RECEIPT APIs
// CLOUDINARY + MONGODB
// ==========================================


// UPLOAD RECEIPT
// ==========================================

app.post(
  "/api/receipts",
  authMiddleware,
  upload.single("image"),
  async (req, res) => {
    let uploadedPublicId = null;

    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select a receipt image.",
        });
      }

      const {
        amount,
        date,
        description,
        category,
      } = req.body;

      const receiptAmount = Number(amount);

      if (
        !Number.isFinite(receiptAmount) ||
        receiptAmount <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid receipt amount.",
        });
      }

      if (date && Number.isNaN(new Date(date).getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid receipt date.",
        });
      }

      const uploadedImage = await uploadToCloudinary(
        req.file.buffer
      );

      uploadedPublicId = uploadedImage.public_id;

      const receipt = await Receipt.create({
        userId: req.userId,
        imageUrl: uploadedImage.secure_url,
        cloudinaryPublicId: uploadedImage.public_id,
        amount: receiptAmount,
        date: date ? new Date(date) : new Date(),
        description:
          typeof description === "string" && description.trim()
            ? description.trim()
            : "Scanned payment",
        category:
          typeof category === "string" && category.trim()
            ? category.trim()
            : "Other",
      });

      return res.status(201).json({
        success: true,
        message: "Receipt uploaded successfully.",
        receipt,
      });
    } catch (error) {
      if (uploadedPublicId) {
        try {
          await deleteFromCloudinary(uploadedPublicId);
        } catch (cleanupError) {
          console.error(
            "Cloudinary cleanup error:",
            cleanupError.message
          );
        }
      }

      console.error("Receipt upload error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to upload receipt.",
      });
    }
  }
);


// GET RECEIPTS
// ==========================================

app.get("/api/receipts", authMiddleware, async (req, res) => {
  try {
    const receipts = await Receipt.find({
      userId: req.userId,
    }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: receipts.length,
      receipts,
    });
  } catch (error) {
    console.error("Get receipts error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch receipts.",
    });
  }
});


// DELETE RECEIPT
// ==========================================

app.delete(
  "/api/receipts/:id",
  authMiddleware,
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid receipt ID.",
        });
      }

      const receipt = await Receipt.findOne({
        _id: id,
        userId: req.userId,
      });

      if (!receipt) {
        return res.status(404).json({
          success: false,
          message: "Receipt not found.",
        });
      }

      await deleteFromCloudinary(receipt.cloudinaryPublicId);

      await Receipt.deleteOne({
        _id: id,
        userId: req.userId,
      });

      return res.status(200).json({
        success: true,
        message: "Receipt deleted successfully.",
      });
    } catch (error) {
      console.error("Delete receipt error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to delete receipt.",
      });
    }
  }
);


// ==========================================
// RESET FINANCIAL DATA
// ==========================================

app.delete(
  "/api/user/reset-financial-data",
  authMiddleware,
  async (req, res) => {
    try {
      const receipts = await Receipt.find({
        userId: req.userId,
      }).select("cloudinaryPublicId");

      const session = await mongoose.startSession();

      let deletedExpenses = 0;
      let deletedGoals = 0;
      let deletedReceipts = 0;

      try {
        await session.withTransaction(async () => {
          const expenseResult = await Expense.deleteMany(
            { userId: req.userId },
            { session }
          );

          const goalResult = await Goal.deleteMany(
            { userId: req.userId },
            { session }
          );

          const receiptResult = await Receipt.deleteMany(
            { userId: req.userId },
            { session }
          );

          const user = await User.findByIdAndUpdate(
            req.userId,
            {
              $set: {
                monthlyIncome: 0,
                incomeSource: "Parents / Family",
                savingsGoal: 0,
                coins: 0,
                completedChallenges: [],
                streak: 0,
                badges: [],
                lastActivityDate: null,
              },
            },
            {
              new: true,
              runValidators: true,
              session,
            }
          );

          if (!user) {
            throw new Error("Student not found.");
          }

          deletedExpenses = expenseResult.deletedCount || 0;
          deletedGoals = goalResult.deletedCount || 0;
          deletedReceipts = receiptResult.deletedCount || 0;
        });
      } finally {
        await session.endSession();
      }

      let cloudinaryCleanupFailures = 0;

      for (const receipt of receipts) {
        if (!receipt.cloudinaryPublicId) {
          continue;
        }

        try {
          await deleteFromCloudinary(
            receipt.cloudinaryPublicId
          );
        } catch (error) {
          cloudinaryCleanupFailures++;

          console.error(
            "Cloudinary receipt cleanup error:",
            error.message
          );
        }
      }

      return res.status(200).json({
        success: true,
        message: "Financial data reset successfully.",
        deletedExpenses,
        deletedGoals,
        deletedReceipts,
        cloudinaryCleanupFailures,
      });
    } catch (error) {
      console.error("Financial reset error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to reset financial data.",
      });
    }
  }
);
// ==========================================
// GOALS APIs
// ==========================================


// ADD GOAL
// ==========================================


app.post("/api/goals", authMiddleware, async (req, res) => {
  try {
    const {
      name,
      title,
      targetAmount,
      savedAmount = 0,
      targetDate,
      deadline,
      category,
    } = req.body;

    // Support both name and title
    const goalName =
      typeof name === "string" ? name.trim() :
      typeof title === "string" ? title.trim() : "";

    const target = Number(targetAmount);
    const saved = Number(savedAmount);

    if (
      !goalName ||
      !Number.isFinite(target) ||
      target <= 0 ||
      !Number.isFinite(saved) ||
      saved < 0 ||
      saved > target
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid goal name and target amount are required.",
      });
    }

    const dateValue = targetDate || deadline || null;

    if (
      dateValue &&
      Number.isNaN(new Date(dateValue).getTime())
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid goal date.",
      });
    }

    const goal = await Goal.create({
      userId: req.userId,
      name: goalName,
      targetAmount: target,
      savedAmount: saved,
      targetDate: dateValue ? new Date(dateValue) : null,
      category:
        typeof category === "string" && category.trim()
          ? category.trim()
          : "Other",
      completed: saved >= target,
    });

    return res.status(201).json({
      success: true,
      message: "Goal created successfully.",
      goal,
    });
  } catch (error) {
    console.error("Add goal error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create goal.",
    });
  }
});



// GET GOALS
// ==========================================

app.get("/api/goals", authMiddleware, async (req, res) => {
  try {
    const goals = await Goal.find({
      userId: req.userId,
    }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: goals.length,
      goals,
    });
  } catch (error) {
    console.error("Get goals error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch goals.",
    });
  }
});


// UPDATE GOAL
// ==========================================

app.put(
  "/api/goals/:id",
  authMiddleware,
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid goal ID.",
        });
      }

      const updates = {};

      if (req.body.title !== undefined) {
        if (
          typeof req.body.title !== "string" ||
          !req.body.title.trim()
        ) {
          return res.status(400).json({
            success: false,
            message: "Invalid goal title.",
          });
        }

        updates.title = req.body.title.trim();
      }

      if (req.body.targetAmount !== undefined) {
        const amount = Number(req.body.targetAmount);

        if (!Number.isFinite(amount) || amount <= 0) {
          return res.status(400).json({
            success: false,
            message: "Invalid target amount.",
          });
        }

        updates.targetAmount = amount;
      }

      if (req.body.deadline !== undefined) {
        if (req.body.deadline === null || req.body.deadline === "") {
          updates.deadline = null;
        } else {
          const parsedDate = new Date(req.body.deadline);

          if (Number.isNaN(parsedDate.getTime())) {
            return res.status(400).json({
              success: false,
              message: "Invalid goal deadline.",
            });
          }

          updates.deadline = parsedDate;
        }
      }

      if (req.body.category !== undefined) {
        if (
          typeof req.body.category !== "string" ||
          !req.body.category.trim()
        ) {
          return res.status(400).json({
            success: false,
            message: "Invalid goal category.",
          });
        }

        updates.category = req.body.category.trim();
      }

      if (req.body.savedAmount !== undefined) {
        const savedAmount = Number(req.body.savedAmount);

        if (
          !Number.isFinite(savedAmount) ||
          savedAmount < 0
        ) {
          return res.status(400).json({
            success: false,
            message: "Invalid saved amount.",
          });
        }

        updates.savedAmount = savedAmount;
      }

      if (req.body.completed !== undefined) {
        if (typeof req.body.completed !== "boolean") {
          return res.status(400).json({
            success: false,
            message: "Invalid completion status.",
          });
        }

        updates.completed = req.body.completed;
      }

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({
          success: false,
          message: "No valid goal changes provided.",
        });
      }

      const goal = await Goal.findOneAndUpdate(
        {
          _id: id,
          userId: req.userId,
        },
        { $set: updates },
        {
          new: true,
          runValidators: true,
        }
      );

      if (!goal) {
        return res.status(404).json({
          success: false,
          message: "Goal not found.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Goal updated successfully.",
        goal,
      });
    } catch (error) {
      console.error("Update goal error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update goal.",
      });
    }
  }
);


// DELETE GOAL
// ==========================================

app.delete(
  "/api/goals/:id",
  authMiddleware,
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid goal ID.",
        });
      }

      const goal = await Goal.findOneAndDelete({
        _id: id,
        userId: req.userId,
      });

      if (!goal) {
        return res.status(404).json({
          success: false,
          message: "Goal not found.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Goal deleted successfully.",
      });
    } catch (error) {
      console.error("Delete goal error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to delete goal.",
      });
    }
  }
);


// ==========================================
// ADMIN LOGIN
// ==========================================

app.post("/api/admin/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const admin = await Admin.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: "Invalid admin credentials.",
      });
    }

    const isPasswordValid = await admin.comparePassword(password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid admin credentials.",
      });
    }

    const token = jwt.sign(
      {
        adminId: String(admin._id),
        role: "admin",
        tokenVersion: Number(admin.tokenVersion ?? 0),
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "90d",
      }
    );

    return res.status(200).json({
      success: true,
      message: "Admin login successful.",
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    console.error("Admin login error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to login admin.",
    });
  }
});


// ==========================================
// CHANGE ADMIN PASSWORD
// ==========================================

app.put(
  "/api/admin/change-password",
  adminAuthMiddleware,
  async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body;

      if (
        typeof currentPassword !== "string" ||
        !currentPassword ||
        typeof newPassword !== "string" ||
        !newPassword
      ) {
        return res.status(400).json({
          success: false,
          message: "Please enter both passwords.",
        });
      }

      if (newPassword.length < 8) {
        return res.status(400).json({
          success: false,
          message: "New password must contain at least 8 characters.",
        });
      }

      if (currentPassword === newPassword) {
        return res.status(400).json({
          success: false,
          message: "New password must be different from current password.",
        });
      }

      const admin = await Admin.findById(req.adminId);

      if (!admin) {
        return res.status(404).json({
          success: false,
          message: "Admin not found.",
        });
      }

      const isPasswordValid = await admin.comparePassword(
        currentPassword
      );

      if (!isPasswordValid) {
        return res.status(400).json({
          success: false,
          message: "Current password is incorrect.",
        });
      }

      admin.password = newPassword;
      admin.tokenVersion = Number(admin.tokenVersion ?? 0) + 1;

      await admin.save();

      const token = jwt.sign(
        {
          adminId: String(admin._id),
          role: "admin",
          tokenVersion: Number(admin.tokenVersion),
        },
        process.env.JWT_SECRET,
        {
          expiresIn: "90d",
        }
      );

      return res.status(200).json({
        success: true,
        message: "Admin password changed successfully.",
        token,
      });
    } catch (error) {
      console.error("Admin password change error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to change admin password.",
      });
    }
  }
);


// ==========================================
// GET ADMIN PROFILE
// ==========================================

app.get(
  "/api/admin/profile",
  adminAuthMiddleware,
  async (req, res) => {
    try {
      const admin = await Admin.findById(req.adminId).select(
        "-password"
      );

      if (!admin) {
        return res.status(404).json({
          success: false,
          message: "Admin not found.",
        });
      }

      return res.status(200).json({
        success: true,
        admin,
      });
    } catch (error) {
      console.error("Get admin profile error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch admin profile.",
      });
    }
  }
);


// ==========================================
// UPDATE ADMIN PROFILE
// ==========================================

app.put(
  "/api/admin/profile",
  adminAuthMiddleware,
  async (req, res) => {
    try {
      const { name, email } = req.body;

      const updates = {};

      if (name !== undefined) {
        if (
          typeof name !== "string" ||
          !name.trim()
        ) {
          return res.status(400).json({
            success: false,
            message: "Valid admin name is required.",
          });
        }

        updates.name = name.trim();
      }

      if (email !== undefined) {
        if (
          typeof email !== "string" ||
          !email.trim()
        ) {
          return res.status(400).json({
            success: false,
            message: "Valid admin email is required.",
          });
        }

        updates.email = email.trim().toLowerCase();
      }

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({
          success: false,
          message: "No profile changes provided.",
        });
      }

      const admin = await Admin.findByIdAndUpdate(
        req.adminId,
        { $set: updates },
        {
          new: true,
          runValidators: true,
        }
      ).select("-password");

      if (!admin) {
        return res.status(404).json({
          success: false,
          message: "Admin not found.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Admin profile updated successfully.",
        admin,
      });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          success: false,
          message: "This email is already in use.",
        });
      }

      console.error("Update admin profile error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update admin profile.",
      });
    }
  }
);


// ==========================================
// GET ADMIN SETTINGS
// ==========================================

app.get(
  "/api/admin/settings",
  adminAuthMiddleware,
  async (req, res) => {
    try {
      const admin = await Admin.findById(req.adminId).select(
        "settings"
      );

      if (!admin) {
        return res.status(404).json({
          success: false,
          message: "Admin not found.",
        });
      }

      return res.status(200).json({
        success: true,
        settings: admin.settings,
      });
    } catch (error) {
      console.error("Get admin settings error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch admin settings.",
      });
    }
  }
);


// ==========================================
// UPDATE ADMIN SETTINGS
// ==========================================

app.put(
  "/api/admin/settings",
  adminAuthMiddleware,
  async (req, res) => {
    try {
      const allowedSettings = [
        "notifications",
        "activityNotifications",
        "announcementNotifications",
        "compactMode",
      ];

      const updates = {};

      for (const key of allowedSettings) {
        if (req.body[key] !== undefined) {
          if (typeof req.body[key] !== "boolean") {
            return res.status(400).json({
              success: false,
              message: `Invalid value for ${key}.`,
            });
          }

          updates[`settings.${key}`] = req.body[key];
        }
      }

      if (req.body.readNotificationIds !== undefined) {
        if (
          !Array.isArray(req.body.readNotificationIds) ||
          !req.body.readNotificationIds.every(
            (id) => typeof id === "string"
          )
        ) {
          return res.status(400).json({
            success: false,
            message: "Invalid read notification IDs.",
          });
        }

        updates["settings.readNotificationIds"] =
          req.body.readNotificationIds;
      }

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({
          success: false,
          message: "No valid settings provided.",
        });
      }

      const admin = await Admin.findByIdAndUpdate(
        req.adminId,
        { $set: updates },
        {
          new: true,
          runValidators: true,
        }
      ).select("settings");

      if (!admin) {
        return res.status(404).json({
          success: false,
          message: "Admin not found.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Admin settings updated successfully.",
        settings: admin.settings,
      });
    } catch (error) {
      console.error("Update admin settings error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update admin settings.",
      });
    }
  }
);

// ==========================================
// STUDENT ANNOUNCEMENTS
// ==========================================


// GET STUDENT ANNOUNCEMENTS
// ==========================================

app.get(
  "/api/announcements",
  authMiddleware,
  async (req, res) => {
    try {
      const announcements = await Announcement.find({
        isActive: { $ne: false },
      }).sort({ createdAt: -1 });

      const readAnnouncements = await StudentAnnouncementRead.find({
        userId: req.userId,
      }).select("announcementId");

      const readIds = new Set(
        readAnnouncements.map((item) =>
          String(item.announcementId)
        )
      );

      const result = announcements.map((announcement) => ({
        ...announcement.toObject(),
        isRead: readIds.has(String(announcement._id)),
      }));

      return res.status(200).json({
        success: true,
        announcements: result,
      });
    } catch (error) {
      console.error("Get announcements error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch announcements.",
      });
    }
  }
);


// MARK ANNOUNCEMENT AS READ
// ==========================================

app.post(
  "/api/announcements/:id/read",
  authMiddleware,
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid announcement ID.",
        });
      }

      const announcement = await Announcement.findOne({
        _id: id,
        isActive: { $ne: false },
      });

      if (!announcement) {
        return res.status(404).json({
          success: false,
          message: "Announcement not found.",
        });
      }

      await StudentAnnouncementRead.findOneAndUpdate(
        {
          userId: req.userId,
          announcementId: id,
        },
        {
          $setOnInsert: {
            userId: req.userId,
            announcementId: id,
          },
        },
        {
          upsert: true,
          new: true,
        }
      );

      return res.status(200).json({
        success: true,
        message: "Announcement marked as read.",
      });
    } catch (error) {
      console.error("Mark announcement read error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update announcement status.",
      });
    }
  }
);


// GET STUDENT ANNOUNCEMENT READ STATUS
// ==========================================

app.get(
  "/api/announcements/read-status",
  authMiddleware,
  async (req, res) => {
    try {
      const readAnnouncements = await StudentAnnouncementRead.find({
        userId: req.userId,
      }).select("announcementId");

      return res.status(200).json({
        success: true,
        readAnnouncementIds: readAnnouncements.map(
          (item) => String(item.announcementId)
        ),
      });
    } catch (error) {
      console.error("Announcement read status error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch read status.",
      });
    }
  }
);

// ==========================================
// MARK ALL STUDENT ANNOUNCEMENTS AS READ
// ==========================================

app.put(
  "/api/announcements/read-all",
  authMiddleware,
  async (req, res) => {
    try {
      const announcements = await Announcement.find({
        isActive: { $ne: false },
      }).select("_id");

      await Promise.all(
        announcements.map((announcement) =>
          StudentAnnouncementRead.findOneAndUpdate(
            {
              userId: req.userId,
              announcementId: announcement._id,
            },
            {
              $setOnInsert: {
                userId: req.userId,
                announcementId: announcement._id,
              },
            },
            {
              upsert: true,
              new: true,
            }
          )
        )
      );

      return res.status(200).json({
        success: true,
        message: "All announcements marked as read.",
      });
    } catch (error) {
      console.error("Mark all announcements read error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to mark all announcements as read.",
      });
    }
  }
);


// ==========================================
// ADMIN ANNOUNCEMENTS
// ==========================================


// GET ALL ANNOUNCEMENTS (ADMIN)
// ==========================================

app.get(
  "/api/admin/announcements",
  adminAuthMiddleware,
  async (req, res) => {
    try {
      const announcements = await Announcement.find()
        .sort({ createdAt: -1 });

      return res.status(200).json({
        success: true,
        announcements,
      });
    } catch (error) {
      console.error("Admin announcements error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch announcements.",
      });
    }
  }
);


// CREATE ANNOUNCEMENT
// ==========================================

app.post(
  "/api/admin/announcements",
  adminAuthMiddleware,
  async (req, res) => {
    try {
      const { title, message, type } = req.body;

      if (
        typeof title !== "string" ||
        !title.trim() ||
        typeof message !== "string" ||
        !message.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Title and message are required.",
        });
      }

      const announcement = await Announcement.create({
        title: title.trim(),
        message: message.trim(),
        type:
          typeof type === "string" && type.trim()
            ? type.trim()
            : "general",
        isActive: true,
        createdBy: req.adminId,
      });

      return res.status(201).json({
        success: true,
        message: "Announcement created successfully.",
        announcement,
      });
    } catch (error) {
      console.error("Create announcement error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to create announcement.",
      });
    }
  }
);


// UPDATE ANNOUNCEMENT
// ==========================================

app.put(
  "/api/admin/announcements/:id",
  adminAuthMiddleware,
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid announcement ID.",
        });
      }

      const updates = {};

      if (req.body.title !== undefined) {
        if (
          typeof req.body.title !== "string" ||
          !req.body.title.trim()
        ) {
          return res.status(400).json({
            success: false,
            message: "Invalid announcement title.",
          });
        }

        updates.title = req.body.title.trim();
      }

      if (req.body.message !== undefined) {
        if (
          typeof req.body.message !== "string" ||
          !req.body.message.trim()
        ) {
          return res.status(400).json({
            success: false,
            message: "Invalid announcement message.",
          });
        }

        updates.message = req.body.message.trim();
      }

      if (req.body.type !== undefined) {
        if (
          typeof req.body.type !== "string" ||
          !req.body.type.trim()
        ) {
          return res.status(400).json({
            success: false,
            message: "Invalid announcement type.",
          });
        }

        updates.type = req.body.type.trim();
      }

      if (req.body.isActive !== undefined) {
        if (typeof req.body.isActive !== "boolean") {
          return res.status(400).json({
            success: false,
            message: "Invalid announcement status.",
          });
        }

        updates.isActive = req.body.isActive;
      }

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({
          success: false,
          message: "No announcement changes provided.",
        });
      }

      const announcement = await Announcement.findByIdAndUpdate(
        id,
        { $set: updates },
        {
          new: true,
          runValidators: true,
        }
      );

      if (!announcement) {
        return res.status(404).json({
          success: false,
          message: "Announcement not found.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Announcement updated successfully.",
        announcement,
      });
    } catch (error) {
      console.error("Update announcement error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update announcement.",
      });
    }
  }
);


// DELETE ANNOUNCEMENT
// ==========================================

app.delete(
  "/api/admin/announcements/:id",
  adminAuthMiddleware,
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid announcement ID.",
        });
      }

      const announcement = await Announcement.findByIdAndDelete(id);

      if (!announcement) {
        return res.status(404).json({
          success: false,
          message: "Announcement not found.",
        });
      }

      await StudentAnnouncementRead.deleteMany({
        announcementId: id,
      });

      return res.status(200).json({
        success: true,
        message: "Announcement deleted successfully.",
      });
    } catch (error) {
      console.error("Delete announcement error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to delete announcement.",
      });
    }
  }
);


// ==========================================
// INITIALIZE ADMIN
// ==========================================

const initializeAdmin = async () => {
  try {
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;
    const adminName = process.env.ADMIN_NAME || "Admin";

    if (!adminEmail || !adminPassword) {
      console.log(
        "Admin initialization skipped. ADMIN_EMAIL or ADMIN_PASSWORD missing."
      );
      return;
    }

    const existingAdmin = await Admin.findOne({
      email: adminEmail.trim().toLowerCase(),
    });

    if (existingAdmin) {
      console.log("Admin account already exists.");
      return;
    }

    await Admin.create({
      name: adminName,
      email: adminEmail.trim().toLowerCase(),
      password: adminPassword,
      role: "admin",
    });

    console.log("Initial admin account created successfully.");
  } catch (error) {
    console.error("Admin initialization error:", error);
  }
};

// ==========================================
// STUDENT ACTIVITY LOG API
// ==========================================

app.post("/api/activity-logs", authMiddleware, async (req, res) => {
  try {
    const { type, title, message = "", extra = {} } = req.body;

    if (
      typeof type !== "string" ||
      typeof title !== "string" ||
      !title.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid activity type and title are required.",
      });
    }

    const user = await User.findById(req.userId).select("name email");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Student not found.",
      });
    }

    const activity = await Activity.create({
      type,
      title: title.trim(),
      message: typeof message === "string" ? message : "",
      studentId: user._id,
      studentName: user.name,
      email: user.email,
      extra:
        extra && typeof extra === "object" ? extra : {},
    });

    return res.status(201).json({
      success: true,
      message: "Activity saved successfully.",
      activity,
    });
  } catch (error) {
    console.error("Save activity error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to save activity.",
    });
  }
});

// ==========================================
// STUDENT FEEDBACK APIs
// ==========================================

// GET STUDENT'S OWN FEEDBACK

app.get("/api/feedback", authMiddleware, async (req, res) => {
  try {
    const feedback = await Feedback.findOne({
      userId: req.userId,
    });

    return res.status(200).json({
      success: true,
      feedback,
    });
  } catch (error) {
    console.error("Fetch feedback error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch feedback.",
    });
  }
});


// SUBMIT OR UPDATE STUDENT FEEDBACK

app.put("/api/feedback", authMiddleware, async (req, res) => {
  try {
    const { rating, category, message } = req.body;

    if (
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid rating between 1 and 5.",
      });
    }

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.trim().length > 1000
    ) {
      return res.status(400).json({
        success: false,
        message: "Feedback message is required and must be within 1000 characters.",
      });
    }

    const validCategories = [
      "Overall Experience",
      "Dashboard",
      "Expense Tracking",
      "Receipt Scanner",
      "Goals and Savings",
      "Reports",
      "Design and Navigation",
      "Other",
    ];

    if (
      typeof category !== "string" ||
      !validCategories.includes(category)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid feedback category.",
      });
    }

    const student = await User.findById(req.userId).select("_id");

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found.",
      });
    }

    const feedback = await Feedback.findOneAndUpdate(
      { userId: req.userId },
      {
        $set: {
          rating,
          category,
          message: message.trim(),
        },
        $setOnInsert: {
          userId: req.userId,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    return res.status(200).json({
      success: true,
      message: "Feedback submitted successfully.",
      feedback,
    });
  } catch (error) {
    console.error("Submit feedback error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to submit feedback.",
    });
  }
});


 // ==========================================
 // ADMIN FEEDBACK API
 // ==========================================

 app.get(
  "/api/admin/feedback",
  adminAuthMiddleware,
  async (req, res) => {
    try {
      const feedbacks = await Feedback.find()
        .populate("userId", "name email")
        .sort({ createdAt: -1 })
        .lean();

      const totalFeedback = feedbacks.length;

      const averageRating =
        totalFeedback > 0
          ? Number(
              (
                feedbacks.reduce(
                  (total, item) => total + item.rating,
                  0
                ) / totalFeedback
              ).toFixed(1)
            )
          : 0;

      const ratingCounts = {
        5: 0,
        4: 0,
        3: 0,
        2: 0,
        1: 0,
      };

      feedbacks.forEach((item) => {
        ratingCounts[item.rating] =
          (ratingCounts[item.rating] || 0) + 1;
      });

      return res.status(200).json({
        success: true,
        totalFeedback,
        averageRating,
        ratingCounts,
        feedbacks,
      });
    } catch (error) {
      console.error("Admin feedback fetch error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch student feedback.",
      });
    }
  }
);

// ==========================================
// DELETE SINGLE STUDENT FEEDBACK
// ==========================================

app.delete(
  "/api/admin/feedback/:id",
  adminAuthMiddleware,
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid feedback ID.",
        });
      }

      const deletedFeedback =
        await Feedback.findByIdAndDelete(id);

      if (!deletedFeedback) {
        return res.status(404).json({
          success: false,
          message: "Feedback not found.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Feedback deleted successfully.",
        deletedId: id,
      });
    } catch (error) {
      console.error("Admin feedback delete error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to delete feedback.",
      });
    }
  }
);


// ==========================================
// PUBLIC CONTACT MESSAGE API
// ==========================================

app.post("/api/contact", async (req, res) => {
  try {
    const { name, email, message } = req.body;

    if (!name?.trim() || !email?.trim() || !message?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please fill in all fields.",
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    if (message.trim().length > 3000) {
      return res.status(400).json({
        success: false,
        message: "Message cannot exceed 3000 characters.",
      });
    }

    const contactMessage = await ContactMessage.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      message: message.trim(),
    });

    return res.status(201).json({
      success: true,
      message: "Your message has been sent successfully!",
      contactMessage,
    });
  } catch (error) {
    console.error("Contact message error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to send your message. Please try again.",
    });
  }
});


// ==========================================
// ADMIN CONTACT MESSAGES API
// ==========================================

app.get(
  "/api/admin/contact-messages",
  adminAuthMiddleware,
  async (req, res) => {
    try {
      const messages = await ContactMessage.find()
        .sort({ createdAt: -1 })
        .lean();

      return res.status(200).json({
        success: true,
        totalMessages: messages.length,
        unreadMessages: messages.filter(
          (item) => item.status === "unread"
        ).length,
        messages,
      });
    } catch (error) {
      console.error("Admin contact messages error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch contact messages.",
      });
    }
  }
);


app.delete(
  "/api/admin/contact-messages/:id",
  adminAuthMiddleware,
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid contact message ID.",
        });
      }

      const deletedMessage = await ContactMessage.findByIdAndDelete(id);

      if (!deletedMessage) {
        return res.status(404).json({
          success: false,
          message: "Contact message not found.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Contact message deleted successfully.",
        deletedId: id,
      });
    } catch (error) {
      console.error("Admin contact message delete error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to delete contact message.",
      });
    }
  }
);


// ==========================================
// ADMIN DASHBOARD API
// ==========================================

app.get("/api/admin/dashboard", adminAuthMiddleware, async (req, res) => {
  try {
    const [students, expenses, goals] = await Promise.all([
      User.find()
        .select("-password")
        .sort({ createdAt: -1 })
        .lean(),

      Expense.find()
        .sort({ date: -1 })
        .lean(),

      Goal.find()
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const expensesByStudent = {};
    const goalsByStudent = {};

    expenses.forEach((expense) => {
      const studentId = String(expense.userId);

      if (!expensesByStudent[studentId]) {
        expensesByStudent[studentId] = [];
      }

      expensesByStudent[studentId].push(expense);
    });

    goals.forEach((goal) => {
      const studentId = String(goal.userId);

      if (!goalsByStudent[studentId]) {
        goalsByStudent[studentId] = [];
      }

      goalsByStudent[studentId].push(goal);
    });

    const formattedStudents = students.map((student) => {
      const studentId = String(student._id);

      return {
        ...student,

        id: studentId,

        financialData: {
          monthlyIncome: student.monthlyIncome || 0,
          savingsGoal: student.savingsGoal || 0,
          coins: student.coins || 0,
          completedChallenges: student.completedChallenges || [],
          streak: student.streak || 0,
          badges: student.badges || [],
          lastActivityDate: student.lastActivityDate || null,
        },

        expenses: expensesByStudent[studentId] || [],

        goals: goalsByStudent[studentId] || [],
      };
    });

    return res.status(200).json({
      success: true,
      students: formattedStudents,
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load admin dashboard.",
    });
  }
});


// ==========================================
// ADMIN ACTIVITY LOGS - GET
// ==========================================

app.get(
  "/api/admin/activity-logs",
  adminAuthMiddleware,
  async (req, res) => {
    try {
      const activities = await Activity.find()
        .sort({ createdAt: -1 })
        .limit(500)
        .lean();

      return res.status(200).json({
        success: true,
        activities,
      });
    } catch (error) {
      console.error("Fetch activity logs error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch activity logs.",
      });
    }
  }
);


// ==========================================
// ADMIN ACTIVITY LOGS - DELETE ALL
// ==========================================

app.delete(
  "/api/admin/activity-logs",
  adminAuthMiddleware,
  async (req, res) => {
    try {
      const result = await Activity.deleteMany({});

      return res.status(200).json({
        success: true,
        message: "Activity logs cleared successfully.",
        deletedCount: result.deletedCount,
      });
    } catch (error) {
      console.error("Clear activity logs error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to clear activity logs.",
      });
    }
  }
);


// ==========================================
// ADMIN - GET ALL STUDENTS
// ==========================================

app.get("/api/admin/students", adminAuthMiddleware, async (req, res) => {
  try {
    const [students, expenses, goals] = await Promise.all([
      User.find()
        .select("-password")
        .sort({ createdAt: -1 })
        .lean(),

      Expense.find().sort({ date: -1 }).lean(),

      Goal.find().sort({ createdAt: -1 }).lean(),
    ]);

    const expensesByStudent = {};
    const goalsByStudent = {};

    expenses.forEach((expense) => {
      const id = String(expense.userId);
      if (!expensesByStudent[id]) expensesByStudent[id] = [];
      expensesByStudent[id].push(expense);
    });

    goals.forEach((goal) => {
      const id = String(goal.userId);
      if (!goalsByStudent[id]) goalsByStudent[id] = [];
      goalsByStudent[id].push(goal);
    });

    const formattedStudents = students.map((student) => {
      const id = String(student._id);
      const studentExpenses = expensesByStudent[id] || [];
      const monthlyIncome = Number(student.monthlyIncome) || 0;

      const totalExpenses = studentExpenses.reduce(
        (sum, expense) => sum + (Number(expense.amount) || 0),
        0
      );

      return {
        ...student,
        id,
        financialData: {
          monthlyIncome,
          savingsGoal: student.savingsGoal || 0,
          coins: student.coins || 0,
          streak: student.streak || 0,
          badges: student.badges || [],
          completedChallenges: student.completedChallenges || [],
          lastActivityDate: student.lastActivityDate || null,
        },
        expenses: studentExpenses,
        goals: goalsByStudent[id] || [],
        totalExpenses,
        currentSavings: Math.max(monthlyIncome - totalExpenses, 0),
      };
    });

    return res.status(200).json({
      success: true,
      students: formattedStudents,
    });
  } catch (error) {
    console.error("Admin get students error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load students.",
    });
  }
});


// ==========================================
// ADMIN - DELETE STUDENT
// ==========================================

app.delete(
  "/api/admin/students/:id",
  adminAuthMiddleware,
  async (req, res) => {
    try {
      const studentId = req.params.id;

      // Validate MongoDB ID
      if (!mongoose.Types.ObjectId.isValid(studentId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid student ID.",
        });
      }

      // Find student first
      const student = await User.findById(studentId);

      if (!student) {
        return res.status(404).json({
          success: false,
          message: "Student not found.",
        });
      }

      // Delete all related student records
      const [
        expensesDeleted,
        goalsDeleted,
        activitiesDeleted,
        receiptsDeleted,
        readsDeleted,
      ] = await Promise.all([
        Expense.deleteMany({ userId: student._id }),
        Goal.deleteMany({ userId: student._id }),
        Activity.deleteMany({ studentId: student._id }),
        Receipt.deleteMany({ userId: student._id }),
        StudentAnnouncementRead.deleteMany({ userId: student._id }),
      ]);

      // Delete student account
      await User.findByIdAndDelete(student._id);

      return res.status(200).json({
        success: true,
        message: "Student and related records deleted successfully.",
        deleted: {
          expenses: expensesDeleted.deletedCount,
          goals: goalsDeleted.deletedCount,
          activities: activitiesDeleted.deletedCount,
          receipts: receiptsDeleted.deletedCount,
          announcementReads: readsDeleted.deletedCount,
        },
      });
    } catch (error) {
      console.error("Admin delete student error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to delete student.",
      });
    }
  }
);

// ==========================================
// ADMIN - GET SINGLE STUDENT DETAILS
// ==========================================

app.get(
  "/api/admin/students/:id",
  adminAuthMiddleware,
  async (req, res) => {
    try {
      const studentId = req.params.id;

      if (!mongoose.Types.ObjectId.isValid(studentId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid student ID.",
        });
      }

      const student = await User.findById(studentId)
        .select("-password")
        .lean();

      if (!student) {
        return res.status(404).json({
          success: false,
          message: "Student not found.",
        });
      }

      const [expenses, goals] = await Promise.all([
        Expense.find({ userId: student._id })
          .sort({ date: -1 })
          .lean(),

        Goal.find({ userId: student._id })
          .sort({ createdAt: -1 })
          .lean(),
      ]);

      const totalExpenses = expenses.reduce(
        (sum, expense) => sum + (Number(expense.amount) || 0),
        0
      );

      const monthlyIncome = Number(student.monthlyIncome) || 0;

      const formattedStudent = {
        ...student,
        id: String(student._id),
        financialData: {
          monthlyIncome,
          savingsGoal: student.savingsGoal || 0,
          coins: student.coins || 0,
          streak: student.streak || 0,
          badges: student.badges || [],
          completedChallenges: student.completedChallenges || [],
          lastActivityDate: student.lastActivityDate || null,
        },
        expenses,
        goals,
        totalExpenses,
        currentSavings: Math.max(monthlyIncome - totalExpenses, 0),
      };

      return res.status(200).json({
        success: true,
        student: formattedStudent,
      });
    } catch (error) {
      console.error("Admin student details error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load student details.",
      });
    }
  }
);


// ==========================================
// ADMIN - GET SINGLE ACTIVITY DETAILS
// ==========================================

app.get(
  "/api/admin/activity-logs/:id",
  adminAuthMiddleware,
  async (req, res) => {
    try {
      const activityId = req.params.id;

      if (!mongoose.Types.ObjectId.isValid(activityId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid activity ID.",
        });
      }

      const activity = await Activity.findById(activityId)
        .populate("studentId", "name email")
        .lean();

      if (!activity) {
        return res.status(404).json({
          success: false,
          message: "Activity record not found.",
        });
      }

      return res.status(200).json({
        success: true,
        activity,
      });
    } catch (error) {
      console.error("Admin activity details error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load activity details.",
      });
    }
  }
);

// ==========================================
// STUDENT PROFILE IMAGE UPLOAD
// ==========================================

app.post(
  "/api/profile/image",
  authMiddleware,
  upload.single("profileImage"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select a profile image.",
        });
      }

      const student = await User.findById(req.userId);

      if (!student) {
        return res.status(404).json({
          success: false,
          message: "Student not found.",
        });
      }

      // Upload new image to Cloudinary
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: "spendwise/profiles",
            resource_type: "image",
          },
          (error, uploadedImage) => {
            if (error) return reject(error);
            resolve(uploadedImage);
          }
        );

        stream.end(req.file.buffer);
      });

      // Save new image URL and public ID
      student.profileImage = result.secure_url;
      student.profileImagePublicId = result.public_id;

      await student.save();

      res.status(200).json({
        success: true,
        message: "Profile image uploaded successfully.",
        profileImage: student.profileImage,
      });
    } catch (error) {
      console.error("Profile image upload error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to upload profile image.",
      });
    }
  }
);


// ==========================================
// STUDENT PROFILE IMAGE DELETE
// ==========================================

app.delete(
  "/api/profile/image",
  authMiddleware,
  async (req, res) => {
    try {
      const student = await User.findById(req.userId);

      if (!student) {
        return res.status(404).json({
          success: false,
          message: "Student not found.",
        });
      }

      if (student.profileImagePublicId) {
        await deleteFromCloudinary(student.profileImagePublicId);
      }

      student.profileImage = "";
      student.profileImagePublicId = "";

      await student.save();

      res.status(200).json({
        success: true,
        message: "Profile image removed successfully.",
      });
    } catch (error) {
      console.error("Profile image delete error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to remove profile image.",
      });
    }
  }
);

// ==========================================
// SPENDWISE AI ROUTES
// ==========================================

app.use("/api/ai", aiRoutes);


// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================

app.use((err, req, res, next) => {
  console.error("Global server error:", err);

  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  return res.status(500).json({
    success: false,
    message: "Internal server error.",
  });
});


// ==========================================
// 404 ROUTE
// ==========================================

app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: "API route not found.",
  });
});


// ==========================================
// START SERVER
// ==========================================

const startServer = async () => {
  try {
    await ensureInitialized();

    const PORT = process.env.PORT || 5001;

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup error:", error);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = app;
