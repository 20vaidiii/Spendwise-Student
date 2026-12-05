
const mongoose = require("mongoose");

const goalSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    name: {
      type: String,
      required: [true, "Goal name is required."],
      trim: true,
    },

    targetAmount: {
      type: Number,
      required: [true, "Target amount is required."],
      min: [0.01, "Target amount must be greater than zero."],
    },

    savedAmount: {
      type: Number,
      default: 0,
      min: [0, "Saved amount cannot be negative."],
    },

    targetDate: {
      type: Date,
      default: null,
    },

    category: {
      type: String,
      trim: true,
      default: "Other",
    },

    completed: {
      type: Boolean,
      default: false,
    },

    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

goalSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("Goal", goalSchema);
