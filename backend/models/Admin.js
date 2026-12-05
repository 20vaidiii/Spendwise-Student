
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

// ==================================
// ADMIN SCHEMA
// ==================================

const adminSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      minlength: [8, "Password must be at least 8 characters"],
    },

    role: {
      type: String,
      default: "admin",
      immutable: true,
    },

    // ==================================
    // TOKEN VERSION
    // ==================================

    tokenVersion: {
      type: Number,
      default: 0,
      min: 0,
    },

    // ==================================
    // ADMIN SETTINGS
    // ==================================

    settings: {
      notifications: {
        type: Boolean,
        default: true,
      },

      activityNotifications: {
        type: Boolean,
        default: true,
      },

      announcementNotifications: {
        type: Boolean,
        default: true,
      },

      compactMode: {
        type: Boolean,
        default: false,
      },

      readNotificationIds: {
        type: [String],
        default: [],
      },
    },
  },
  {
    timestamps: true,
  }
);

// ==================================
// PASSWORD HASHING
// ==================================

adminSchema.pre("save", async function () {
  if (!this.isModified("password")) {
    return;
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// ==================================
// PASSWORD COMPARISON
// ==================================

adminSchema.methods.comparePassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

// ==================================
// CREATE ADMIN MODEL
// ==================================

const Admin = mongoose.model("Admin", adminSchema);

module.exports = Admin;
