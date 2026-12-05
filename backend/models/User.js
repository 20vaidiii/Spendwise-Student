
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

// USER SCHEMA
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },

    // Google Authentication
    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },

    profileImage: {
      type: String,
      default: "",
    },

    profileImagePublicId: {
      type: String,
      default: "",
    },

    // Optional for Google users
    password: {
      type: String,
      required: function () {
        return !this.googleId;
      },
      minlength: [8, "Password must be at least 8 characters"],
    },

        // Forgot Password OTP
        resetPasswordOtpHash: {
          type: String,
          select: false,
        },
    
        resetPasswordOtpExpiresAt: {
          type: Date,
          select: false,
        },
    
        resetPasswordOtpAttempts: {
          type: Number,
          default: 0,
          select: false,
        },
    
        resetPasswordVerifiedUntil: {
          type: Date,
          select: false,
        },
        resetPasswordTokenHash: {
          type: String,
          select: false,
        },

    monthlyIncome: {
      type: Number,
      default: 0,
      min: 0,
    },

    incomeSource: {
      type: String,
      enum: [
        "Parents / Family",
        "Part-time Work",
        "Scholarship",
        "Gift",
      ],
      default: "Parents / Family",
    },

    savingsGoal: {
      type: Number,
      default: 0,
      min: 0,
    },

    coins: {
      type: Number,
      default: 0,
      min: 0,
    },

    completedChallenges: {
      type: [String],
      default: [],
    },

    streak: {
      type: Number,
      default: 0,
      min: 0,
    },

    badges: {
      type: [String],
      default: [],
    },

    lastActivityDate: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// PASSWORD HASHING
userSchema.pre("save", async function () {
  if (!this.password || !this.isModified("password")) {
    return;
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// PASSWORD COMPARISON
userSchema.methods.comparePassword = async function (enteredPassword) {
  if (!this.password) return false;

  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model("User", userSchema);

module.exports = User;
