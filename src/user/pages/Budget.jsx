import { useEffect, useState } from "react";
import { motion } from "framer-motion";

import {
  FaWallet,
  FaPiggyBank,
  FaChartLine,
  FaEdit,
  FaCheck,
  FaExclamationTriangle,
  FaShieldAlt,
  FaArrowDown,
  FaArrowUp,
} from "react-icons/fa";

import { useExpenses } from "../../context/ExpenseContext";

const Budget = () => {
  const {
    monthlyIncome = 0,
    totalExpenses = 0,
    remainingBudget = 0,
    budget = 0,
    budgetPercentage = 0,
    updateBudget,
  } = useExpenses();

  const [budgetInput, setBudgetInput] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [message, setMessage] = useState("");

  /* ============================================================
     CURRENCY FORMAT
  ============================================================ */

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number(amount) || 0);
  };

  /* ============================================================
     LOAD CURRENT BUDGET INTO INPUT
  ============================================================ */

  useEffect(() => {
    if (budget > 0) {
      setBudgetInput(String(budget));
    } else if (monthlyIncome > 0) {
      /*
        If the user doesn't have a budget yet,
        suggest 80% of their monthly income.
      */
      setBudgetInput(
        String(Math.round(monthlyIncome * 0.8))
      );
    }
  }, [budget, monthlyIncome]);

  /* ============================================================
     SAFE VALUES
  ============================================================ */

  const safeBudget = Number(budget) || 0;
  const safeIncome = Number(monthlyIncome) || 0;
  const safeExpenses = Number(totalExpenses) || 0;

  const safePercentage = Math.min(
    Math.max(Number(budgetPercentage) || 0, 0),
    100
  );

  const safeRemaining = Number(remainingBudget) || 0;

  /* ============================================================
     BUDGET STATUS
  ============================================================ */

  const getBudgetStatus = () => {
    if (safeBudget <= 0) {
      return {
        title: "Set your budget",
        text: "Create a monthly spending limit to start managing your money.",
        icon: FaWallet,
        bg: "bg-[#E0FFFA]",
        color: "text-[#4CAF91]",
      };
    }

    if (safeExpenses > safeBudget) {
      return {
        title: "Budget exceeded",
        text: "You've spent more than your planned monthly budget.",
        icon: FaExclamationTriangle,
        bg: "bg-[#FCE2DA]",
        color: "text-[#EB5757]",
      };
    }

    if (safePercentage >= 90) {
      return {
        title: "Almost at your limit",
        text: "Be careful with your spending for the rest of the month.",
        icon: FaExclamationTriangle,
        bg: "bg-[#FFF8D9]",
        color: "text-[#D8AE22]",
      };
    }

    if (safePercentage >= 70) {
      return {
        title: "Keep an eye on spending",
        text: "You've used most of your monthly budget.",
        icon: FaChartLine,
        bg: "bg-[#FFF8D9]",
        color: "text-[#D8AE22]",
      };
    }

    return {
      title: "You're doing great!",
      text: "Your spending is comfortably within your budget.",
      icon: FaShieldAlt,
      bg: "bg-[#E0FFFA]",
      color: "text-[#4CAF91]",
    };
  };

  const status = getBudgetStatus();

  const StatusIcon = status.icon;

  /* ============================================================
     SAVE BUDGET
  ============================================================ */

  const handleSaveBudget = (event) => {
    event.preventDefault();

    const numericBudget = Number(budgetInput);

    if (!numericBudget || numericBudget <= 0) {
      setMessage("Please enter a valid budget amount.");
      return;
    }

    if (numericBudget > 100000000) {
      setMessage("Please enter a reasonable budget amount.");
      return;
    }

    updateBudget(numericBudget);

    setMessage("Budget updated successfully! ✨");
    setIsEditing(false);

    setTimeout(() => {
      setMessage("");
    }, 2500);
  };

  /* ============================================================
     QUICK BUDGET OPTIONS
  ============================================================ */

  const quickBudgets = safeIncome
    ? [
        {
          label: "60%",
          amount: Math.round(safeIncome * 0.6),
        },
        {
          label: "70%",
          amount: Math.round(safeIncome * 0.7),
        },
        {
          label: "80%",
          amount: Math.round(safeIncome * 0.8),
        },
      ]
    : [];

  return (
    <div className="mx-auto w-full max-w-7xl py-6">

      {/* ========================================================
          HERO
      ======================================================== */}

      <motion.section
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[#7AACEB] via-[#9D8FE8] to-[#EF99B4] p-6 text-white shadow-xl sm:p-8"
      >
        <motion.div
          animate={{
            scale: [1, 1.15, 1],
            rotate: [0, 10, 0],
          }}
          transition={{
            duration: 7,
            repeat: Infinity,
          }}
          className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10"
        />

        <motion.div
          animate={{
            x: [0, 20, 0],
            y: [0, -15, 0],
          }}
          transition={{
            duration: 6,
            repeat: Infinity,
          }}
          className="absolute -bottom-20 left-1/3 h-52 w-52 rounded-full bg-white/10"
        />

        <div className="relative z-10">

          <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/65">
            Smart Budgeting ✨
          </p>

          <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
            Your Monthly Budget 💰
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/75">
            Set a spending limit, monitor your progress and
            make every rupee count.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">

            <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md">
              <p className="text-[10px] uppercase tracking-wider text-white/60">
                Income
              </p>

              <p className="mt-1 text-lg font-extrabold">
                {formatCurrency(safeIncome)}
              </p>
            </div>

            <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md">
              <p className="text-[10px] uppercase tracking-wider text-white/60">
                Budget
              </p>

              <p className="mt-1 text-lg font-extrabold">
                {formatCurrency(safeBudget)}
              </p>
            </div>

            <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md">
              <p className="text-[10px] uppercase tracking-wider text-white/60">
                Spent
              </p>

              <p className="mt-1 text-lg font-extrabold">
                {formatCurrency(safeExpenses)}
              </p>
            </div>

            <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md">
              <p className="text-[10px] uppercase tracking-wider text-white/60">
                Remaining
              </p>

              <p className="mt-1 text-lg font-extrabold">
                {formatCurrency(safeRemaining)}
              </p>
            </div>

          </div>
        </div>
      </motion.section>

      {/* ========================================================
          MAIN GRID
      ======================================================== */}

      <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">

        {/* ======================================================
            BUDGET PROGRESS
        ====================================================== */}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 20 }}
          whileHover={{ y: 15 }}
          className="rounded-[28px] border border-white/80 bg-white/70 p-6 shadow-lg backdrop-blur-xl sm:p-8"
        >

          <div className="flex items-start justify-between gap-4">

            <div className="flex items-center gap-3">

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C6EBFD] text-[#4F8FD8]">
                <FaWallet />
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF]">
                  Monthly Limit
                </p>

                <h2 className="text-xl font-extrabold text-[#374151]">
                  {formatCurrency(safeBudget)}
                </h2>
              </div>

            </div>

            <motion.button
              whileTap={{ scale: 0.92 }}
              onClick={() => {
                setBudgetInput(
                  safeBudget
                    ? String(safeBudget)
                    : ""
                );

                setIsEditing(true);
              }}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#7AACEB] shadow-sm hover:bg-[#C6EBFD]"
              aria-label="Edit budget"
            >
              <FaEdit />
            </motion.button>

          </div>

          {/* Circular Percentage */}

          <div className="mt-8 flex items-center justify-center">

            <div className="relative flex h-52 w-52 items-center justify-center">

              <svg
                className="h-full w-full -rotate-90"
                viewBox="0 0 100 100"
              >
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke="#EEF2F7"
                  strokeWidth="8"
                />

                <motion.circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke={
                    safePercentage >= 90
                      ? "#EB5757"
                      : safePercentage >= 70
                      ? "#F2C94C"
                      : "#7AACEB"
                  }
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray="264"
                  initial={{
                    strokeDashoffset: 264,
                  }}
                  animate={{
                    strokeDashoffset:
                      264 -
                      (264 *
                        safePercentage) /
                        100,
                  }}
                  transition={{
                    duration: 1.2,
                    ease: "easeOut",
                  }}
                />
              </svg>

              <div className="absolute text-center">

                <p className="text-4xl font-extrabold text-[#374151]">
                  {Math.round(safePercentage)}%
                </p>

                <p className="mt-1 text-xs font-medium text-[#9CA3AF]">
                  budget used
                </p>

              </div>

            </div>

          </div>

          {/* Amount Information */}

          <div className="mt-7 grid grid-cols-2 gap-3">

            <div className="rounded-2xl bg-[#FCE2DA]/70 p-4">

              <div className="flex items-center gap-2 text-[#EF99B4]">
                <FaArrowUp className="text-xs" />

                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Spent
                </span>
              </div>

              <p className="mt-2 text-lg font-extrabold text-[#374151]">
                {formatCurrency(safeExpenses)}
              </p>

            </div>

            <div className="rounded-2xl bg-[#E0FFFA]/70 p-4">

              <div className="flex items-center gap-2 text-[#4CAF91]">
                <FaArrowDown className="text-xs" />

                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Remaining
                </span>
              </div>

              <p className="mt-2 text-lg font-extrabold text-[#374151]">
                {formatCurrency(
                  Math.max(safeRemaining, 0)
                )}
              </p>

            </div>

          </div>

        </motion.div>

        {/* ======================================================
            SET BUDGET CARD
        ====================================================== */}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="rounded-[28px] border border-white/80 bg-white/70 p-6 shadow-lg backdrop-blur-xl sm:p-8"
        >

          <div className="flex items-center gap-3">

            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FCE2DA] text-[#EF99B4]">
              <FaPiggyBank />
            </div>

            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF]">
                Budget Planner
              </p>

              <h2 className="text-xl font-extrabold text-[#374151]">
                Set Your Limit
              </h2>
            </div>

          </div>

          {!isEditing && (
            <div className="mt-8">

              <div className="rounded-3xl bg-gradient-to-br from-[#FCE2DA] via-[#E0FFFA] to-[#C6EBFD] p-6">

                <p className="text-xs font-semibold text-[#6B7280]">
                  Current monthly budget
                </p>

                <p className="mt-2 text-3xl font-extrabold text-[#374151]">
                  {formatCurrency(safeBudget)}
                </p>

                <p className="mt-2 text-xs leading-5 text-[#6B7280]">
                  A good budget gives you freedom
                  while keeping your spending under
                  control.
                </p>

              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  setBudgetInput(
                    safeBudget
                      ? String(safeBudget)
                      : ""
                  );

                  setIsEditing(true);
                }}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#7AACEB] to-[#9D8FE8] px-5 py-4 text-sm font-extrabold text-white shadow-lg"
              >
                <FaEdit />
                {safeBudget > 0
                  ? "Update Budget"
                  : "Set Budget"}
              </motion.button>

            </div>
          )}

          {isEditing && (
            <form
              onSubmit={handleSaveBudget}
              className="mt-7"
            >

              <label className="mb-2 block text-xs font-bold text-[#6B7280]">
                Monthly Budget Amount
              </label>

              <div className="relative">

                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-extrabold text-[#7AACEB]">
                  ₹
                </span>

                <input
                  type="number"
                  min="1"
                  step="1"
                  value={budgetInput}
                  onChange={(event) => {
                    setBudgetInput(
                      event.target.value
                    );

                    setMessage("");
                  }}
                  placeholder="Example: 12000"
                  className="w-full rounded-2xl border border-[#E5E7EB] bg-white px-4 py-4 pl-10 text-lg font-bold text-[#374151] outline-none placeholder:text-[#C4C7CD] focus:border-[#7AACEB] focus:ring-4 focus:ring-[#7AACEB]/10"
                />

              </div>

              {/* Quick Options */}

              {quickBudgets.length > 0 && (
                <div className="mt-4">

                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF]">
                    Quick suggestions
                  </p>

                  <div className="grid grid-cols-3 gap-2">

                    {quickBudgets.map(
                      (item) => (
                        <button
                          type="button"
                          key={item.label}
                          onClick={() =>
                            setBudgetInput(
                              String(
                                item.amount
                              )
                            )
                          }
                          className="rounded-xl border border-[#E5E7EB] bg-white px-2 py-3 text-center hover:border-[#7AACEB] hover:bg-[#C6EBFD]/30"
                        >
                          <p className="text-xs font-extrabold text-[#374151]">
                            {item.label}
                          </p>

                          <p className="mt-1 text-[9px] text-[#9CA3AF]">
                            {formatCurrency(
                              item.amount
                            )}
                          </p>
                        </button>
                      )
                    )}

                  </div>

                </div>
              )}

              {message && (
                <motion.p
                  initial={{
                    opacity: 0,
                    y: -5,
                  }}
                  animate={{
                    opacity: 1,
                    y: 0,
                  }}
                  className={`mt-3 rounded-xl px-3 py-2 text-xs font-semibold ${
                    message.includes("successfully")
                      ? "bg-[#E0FFFA] text-[#4CAF91]"
                      : "bg-[#FCE2DA] text-[#C85D7B]"
                  }`}
                >
                  {message}
                </motion.p>
              )}

              <div className="mt-5 flex gap-2">

                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setMessage("");
                  }}
                  className="flex-1 rounded-2xl border border-[#E5E7EB] bg-white px-4 py-4 text-sm font-bold text-[#6B7280] hover:bg-[#F8FAFC]"
                >
                  Cancel
                </button>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  type="submit"
                  className="flex flex-[1.5] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#7AACEB] to-[#9D8FE8] px-4 py-4 text-sm font-extrabold text-white shadow-lg"
                >
                  <FaCheck />
                  Save Budget
                </motion.button>

              </div>

            </form>
          )}

        </motion.div>

      </section>

      {/* ========================================================
          STATUS CARD
      ======================================================== */}

      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="mt-6 rounded-[28px] border border-white/80 bg-white/70 p-6 shadow-lg backdrop-blur-xl"
      >

        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">

          <div
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${status.bg} ${status.color}`}
          >
            <StatusIcon />
          </div>

          <div className="flex-1">

            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9CA3AF]">
              Budget Status
            </p>

            <h3 className="mt-1 text-lg font-extrabold text-[#374151]">
              {status.title}
            </h3>

            <p className="mt-1 text-xs leading-5 text-[#6B7280]">
              {status.text}
            </p>

          </div>

          <div className="rounded-2xl bg-[#F8FAFC] px-5 py-4 text-center">

            <p className="text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF]">
              Available
            </p>

            <p className="mt-1 text-xl font-extrabold text-[#374151]">
              {formatCurrency(
                Math.max(safeRemaining, 0)
              )}
            </p>

          </div>

        </div>

      </motion.section>

      {/* ========================================================
          SMART TIP
      ======================================================== */}

      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="mt-6 overflow-hidden rounded-[28px] border border-white/80 bg-gradient-to-r from-[#E0FFFA] via-[#C6EBFD] to-[#FCE2DA] p-6 shadow-lg"
      >

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">

          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-[#7AACEB] shadow-sm">
            <FaChartLine />
          </div>

          <div>

            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#7AACEB]">
              Smart Budget Tip ✨
            </p>

            <p className="mt-1 text-sm font-bold leading-6 text-[#374151]">
              {safeBudget <= 0
                ? "Set a monthly budget to start building healthier spending habits."
                : safePercentage >= 90
                ? "You're close to your budget limit. Pause and review your upcoming expenses before spending more."
                : safePercentage >= 70
                ? "You've used more than 70% of your budget. Try keeping your remaining expenses intentional."
                : "Great start! Keeping some room in your budget gives you flexibility for unexpected expenses."}
            </p>

          </div>

        </div>

      </motion.section>

    </div>
  );
};

export default Budget;