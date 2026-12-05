
// ==================================
// 1. DNS CONFIGURATION
// ==================================

const dns = require("dns");

dns.setServers(["8.8.8.8", "1.1.1.1"]);

// ==================================
// 2. ENVIRONMENT VARIABLES
// ==================================

require("dotenv").config();

// ==================================
// 3. IMPORTS
// ==================================

const express = require("express");
const connectDB = require("./config/db");
const Expense = require("./models/Expense");
const User = require("./models/User");
const jwt = require("jsonwebtoken");
const authMiddleware = require("./middleware/authMiddleware");

// ==================================
// 4. APP CONFIGURATION
// ==================================

const app = express();
const PORT = process.env.PORT || 5001;

// ==================================
// 5. BUILT-IN MIDDLEWARE
// ==================================

app.use(express.json());

// ==================================
// 6. REQUEST LOGGER
// ==================================

app.use((req, res, next) => {
  console.log("Request Method:", req.method);
  console.log("Request URL:", req.url);
  next();
});

// ==================================
// 7. TEST API
// ==================================

app.get("/api/test", (req, res) => {
  res.status(200).json({
    success: true,
    message: "SpendWise Backend is Working!",
  });
});

// ==================================
// 8. REGISTER API
// ==================================

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid name, email and password",
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered",
      });
    }

    const newUser = new User({
      name: name.trim(),
      email: normalizedEmail,
      password,
    });

    const savedUser = await newUser.save();

    res.status(201).json({
      success: true,
      message: "Registration successful!",
      user: {
        id: savedUser._id,
        name: savedUser.name,
        email: savedUser.email,
      },
    });

  } catch (error) {
    console.error("Registration Error:", error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered",
      });
    }

    res.status(500).json({
      success: false,
      message: "Registration failed",
    });
  }
});

// ==================================
// 9. LOGIN API
// ==================================

app.post("/api/auth/login", async (req, res) => {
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
        message: "Please provide email and password",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "JWT configuration is missing",
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const isPasswordCorrect = await user.comparePassword(password);

    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = jwt.sign(
      { userId: user._id.toString() },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.status(200).json({
      success: true,
      message: "Login successful!",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });

  } catch (error) {
    console.error("Login Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Login failed",
    });
  }
});

// ==========================================
// 10. GET STUDENT FINANCIAL DATA (PROTECTED)
// ==========================================

app.get(
  "/api/user/financial-data",
  authMiddleware,
  async (req, res) => {
    try {
      const user = await User.findById(req.userId).select(
        "monthlyIncome savingsGoal coins completedChallenges streak badges lastActivityDate"
      );

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "Student account not found",
        });
      }

      res.status(200).json({
        success: true,
        message: "Financial data fetched successfully",
        financialData: {
          monthlyIncome: user.monthlyIncome,
          savingsGoal: user.savingsGoal,
          coins: user.coins,
          completedChallenges: user.completedChallenges,
          streak: user.streak,
          badges: user.badges,
          lastActivityDate: user.lastActivityDate,
        },
      });

    } catch (error) {
      console.error("Fetch Financial Data Error:", error.message);

      res.status(500).json({
        success: false,
        message: "Failed to fetch financial data",
      });
    }
  }
);

// ==========================================
// 11. UPDATE STUDENT FINANCIAL DATA (PROTECTED)
// ==========================================

app.put(
  "/api/user/financial-data",
  authMiddleware,
  async (req, res) => {
    try {
      const allowedFields = [
        "monthlyIncome",
        "savingsGoal",
        "coins",
        "completedChallenges",
        "streak",
        "badges",
        "lastActivityDate",
      ];

      const updateData = {};

      // Accept only approved financial fields
      for (const field of allowedFields) {
        if (Object.prototype.hasOwnProperty.call(req.body, field)) {
          updateData[field] = req.body[field];
        }
      }

      if (Object.keys(updateData).length === 0) {
        return res.status(400).json({
          success: false,
          message: "No valid financial data provided",
        });
      }

      // Validate numeric fields
      const numericFields = [
        "monthlyIncome",
        "savingsGoal",
        "coins",
        "streak",
      ];

      for (const field of numericFields) {
        if (field in updateData) {
          const value = updateData[field];

          if (
            typeof value !== "number" ||
            !Number.isFinite(value) ||
            value < 0
          ) {
            return res.status(400).json({
              success: false,
              message: `${field} must be a valid non-negative number`,
            });
          }
        }
      }

      // Validate completed challenges
      if (
        "completedChallenges" in updateData &&
        (!Array.isArray(updateData.completedChallenges) ||
          !updateData.completedChallenges.every(
            (item) => typeof item === "string"
          ))
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid completed challenges data",
        });
      }

      // Validate badges
      if (
        "badges" in updateData &&
        (!Array.isArray(updateData.badges) ||
          !updateData.badges.every(
            (item) => typeof item === "string"
          ))
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid badges data",
        });
      }

      // Validate last activity date
      if (
        "lastActivityDate" in updateData &&
        updateData.lastActivityDate !== null &&
        (typeof updateData.lastActivityDate !== "string" ||
          !/^\d{4}-\d{2}-\d{2}$/.test(
            updateData.lastActivityDate
          ))
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid last activity date",
        });
      }

      // Update only the authenticated student's document
      const updatedUser = await User.findByIdAndUpdate(
        req.userId,
        {
          $set: updateData,
        },
        {
          new: true,
          runValidators: true,
        }
      ).select(
        "monthlyIncome savingsGoal coins completedChallenges streak badges lastActivityDate"
      );

      if (!updatedUser) {
        return res.status(404).json({
          success: false,
          message: "Student account not found",
        });
      }

      res.status(200).json({
        success: true,
        message: "Financial data updated successfully",
        financialData: {
          monthlyIncome: updatedUser.monthlyIncome,
          savingsGoal: updatedUser.savingsGoal,
          coins: updatedUser.coins,
          completedChallenges: updatedUser.completedChallenges,
          streak: updatedUser.streak,
          badges: updatedUser.badges,
          lastActivityDate: updatedUser.lastActivityDate,
        },
      });

    } catch (error) {
      console.error("Update Financial Data Error:", error.message);

      res.status(500).json({
        success: false,
        message: "Failed to update financial data",
      });
    }
  }
);

// ==================================
// 12. ADD EXPENSE API (PROTECTED)
// ==================================

app.post("/api/expenses", authMiddleware, async (req, res) => {
  try {
    const { category, amount, description, date } = req.body;

    if (
      typeof category !== "string" ||
      !category.trim() ||
      amount === undefined ||
      amount === null ||
      amount === ""
    ) {
      return res.status(400).json({
        success: false,
        message: "Category and amount are required",
      });
    }

    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Amount must be a valid positive number",
      });
    }

    const newExpense = new Expense({
      userId: req.userId,
      category: category.trim(),
      amount: Number(amount),
      description,
      ...(date ? { date } : {}),
    });

    const savedExpense = await newExpense.save();

    res.status(201).json({
      success: true,
      message: "Expense saved successfully!",
      expense: savedExpense,
    });

  } catch (error) {
    console.error("Add Expense Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to save expense",
    });
  }
});

// ==================================
// 13. GET USER'S EXPENSES API (PROTECTED)
// ==================================

app.get("/api/expenses", authMiddleware, async (req, res) => {
  try {
    const expenses = await Expense.find({
      userId: req.userId,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      message: "User expenses fetched successfully!",
      totalExpenses: expenses.length,
      expenses,
    });

  } catch (error) {
    console.error("Fetch Expenses Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch expenses",
    });
  }
});

// ==================================
// 14. UPDATE EXPENSE API (PROTECTED)
// ==================================

app.put("/api/expenses/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { category, amount, description, date } = req.body;

    if (
      category === undefined &&
      amount === undefined &&
      description === undefined &&
      date === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one field to update",
      });
    }

    if (
      category !== undefined &&
      (typeof category !== "string" || !category.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Category cannot be empty",
      });
    }

    if (
      amount !== undefined &&
      (amount === "" ||
        !Number.isFinite(Number(amount)) ||
        Number(amount) <= 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Amount must be a valid positive number",
      });
    }

    const updateData = {};

    if (category !== undefined) {
      updateData.category = category.trim();
    }

    if (amount !== undefined) {
      updateData.amount = Number(amount);
    }

    if (description !== undefined) {
      updateData.description = description;
    }

    if (date !== undefined) {
      updateData.date = date;
    }

    const updatedExpense = await Expense.findOneAndUpdate(
      {
        _id: id,
        userId: req.userId,
      },
      { $set: updateData },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedExpense) {
      return res.status(404).json({
        success: false,
        message: "Expense not found!",
      });
    }

    res.status(200).json({
      success: true,
      message: "Expense updated successfully!",
      expense: updatedExpense,
    });

  } catch (error) {
    console.error("Update Expense Error:", error.message);

    const status = error.name === "CastError" ? 400 : 500;

    res.status(status).json({
      success: false,
      message: status === 400
        ? "Invalid expense ID"
        : "Failed to update expense",
    });
  }
});

// ==================================
// 15. DELETE EXPENSE API (PROTECTED)
// ==================================

app.delete("/api/expenses/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    const deletedExpense = await Expense.findOneAndDelete({
      _id: id,
      userId: req.userId,
    });

    if (!deletedExpense) {
      return res.status(404).json({
        success: false,
        message: "Expense not found!",
      });
    }

    res.status(200).json({
      success: true,
      message: "Expense deleted successfully!",
      expense: deletedExpense,
    });

  } catch (error) {
    console.error("Delete Expense Error:", error.message);

    const status = error.name === "CastError" ? 400 : 500;

    res.status(status).json({
      success: false,
      message: status === 400
        ? "Invalid expense ID"
        : "Failed to delete expense",
    });
  }
});

// ==================================
// 16. CONNECT DATABASE + START SERVER
// ==================================

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(
        `SpendWise server running on http://localhost:${PORT}`
      );
    });

  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
