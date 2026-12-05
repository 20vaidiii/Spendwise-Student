
const mongoose = require("mongoose");

// ==================================
// EXPENSE SCHEMA
// ==================================

const expenseSchema = new mongoose.Schema(
  {
    // Expense Owner
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required"],
    },

    // Expense Category
    category: {
      type: String,
      required: [true, "Expense category is required"],
      trim: true,
    },

    // Expense Amount
    amount: {
      type: Number,
      required: [true, "Expense amount is required"],
      min: [0.01, "Amount must be greater than zero"],
    },

    // Expense Description
    description: {
      type: String,
      trim: true,
      default: "",
    },

    // Expense Date
    date: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// ==================================
// CREATE EXPENSE MODEL
// ==================================

const Expense = mongoose.model("Expense", expenseSchema);

module.exports = Expense;
