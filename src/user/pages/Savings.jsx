
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

import {
  FaPiggyBank,
  FaBullseye,
  FaEdit,
  FaCheck,
  FaArrowUp,
  FaCoins,
  FaLightbulb,
  FaTrophy,
} from "react-icons/fa";

import { useExpenses } from "../../context/ExpenseContext";

const Savings = () => {
  const {
    loadingData,
    monthlyIncome = 0,
    monthlyExpenses = 0,
    currentSavings = 0,
    savingsGoal = 0,
    updateSavingsGoalDetails,
  } = useExpenses();

  const [goalInput, setGoalInput] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");

  const messageTimerRef = useRef(null);

  /* ============================================================
     FORMAT CURRENCY
  ============================================================ */

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number(amount) || 0);
  };

  /* ============================================================
     SAFE VALUES
  ============================================================ */

  const income = Number(monthlyIncome) || 0;
  const expenses = Number(monthlyExpenses) || 0;
  const savings = Number(currentSavings) || 0;
  const goal = Number(savingsGoal) || 0;

  const rawPercentage =
    goal > 0 ? (savings / goal) * 100 : 0;

  const percentage = Math.min(
    Math.max(rawPercentage, 0),
    100
  );

  const remainingGoal = Math.max(goal - savings, 0);

  /* ============================================================
     LOAD SAVINGS GOAL AFTER FINANCIAL DATA LOADS
  ============================================================ */

  useEffect(() => {
    if (loadingData || isEditing) return;

    if (goal > 0) {
      setGoalInput(String(goal));
    } else if (income > 0) {
      setGoalInput(String(Math.round(income * 0.2)));
    } else {
      setGoalInput("");
    }
  }, [loadingData, goal, income, isEditing]);

  /* ============================================================
     CLEANUP TIMER
  ============================================================ */

  useEffect(() => {
    return () => {
      if (messageTimerRef.current) {
        clearTimeout(messageTimerRef.current);
      }
    };
  }, []);

  /* ============================================================
     SHOW MESSAGE
  ============================================================ */

  const showMessage = (text) => {
    setMessage(text);

    if (messageTimerRef.current) {
      clearTimeout(messageTimerRef.current);
    }

    messageTimerRef.current = setTimeout(() => {
      setMessage("");
      messageTimerRef.current = null;
    }, 3000);
  };

  /* ============================================================
     SAVE GOAL - MONGODB CONFIRMED
  ============================================================ */

  const handleSaveGoal = async (event) => {
    event.preventDefault();

    if (isSaving) return;

    const numericGoal = Number(goalInput);

    if (
      goalInput.trim() === "" ||
      !Number.isFinite(numericGoal) ||
      numericGoal <= 0
    ) {
      showMessage("Please enter a valid savings goal.");
      return;
    }

    if (numericGoal > 100000000) {
      showMessage("Please enter a reasonable savings goal.");
      return;
    }

    if (typeof updateSavingsGoalDetails !== "function") {
      showMessage(
        "Savings service is unavailable. Please refresh the page."
      );
      return;
    }

    setIsSaving(true);
    setMessage("");

    if (messageTimerRef.current) {
      clearTimeout(messageTimerRef.current);
      messageTimerRef.current = null;
    }

    try {
      const result = await updateSavingsGoalDetails(numericGoal);

      if (!result?.success) {
        showMessage(
          result?.message ||
            "Unable to update your savings goal. Please try again."
        );

        return;
      }

      setGoalInput(String(numericGoal));
      setIsEditing(false);

      showMessage("Savings goal updated successfully! ✨");
    } catch (error) {
      console.error("Savings goal update error:", error);

      showMessage(
        error.message ||
          "Something went wrong. Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  };

  /* ============================================================
     QUICK GOALS
  ============================================================ */

  const quickGoals = income
    ? [
        {
          label: "20%",
          amount: Math.round(income * 0.2),
        },
        {
          label: "30%",
          amount: Math.round(income * 0.3),
        },
        {
          label: "40%",
          amount: Math.round(income * 0.4),
        },
      ].filter((item) => item.amount > 0)
    : [];

  /* ============================================================
     SAVINGS STATUS
  ============================================================ */

  const getSavingsStatus = () => {
    if (goal <= 0) {
      return {
        title: "Start your savings journey",
        text: "Set a savings goal and start building your financial safety net.",
        icon: FaBullseye,
        bg: "bg-[#C6EBFD]",
        color: "text-[#4F8FD8]",
      };
    }

    if (percentage >= 100) {
      return {
        title: "Goal achieved! 🎉",
        text: "Amazing! You've reached your current savings goal.",
        icon: FaTrophy,
        bg: "bg-[#FFF8D9]",
        color: "text-[#D8AE22]",
      };
    }

    if (percentage >= 75) {
      return {
        title: "Almost there!",
        text: "You're very close to reaching your savings goal.",
        icon: FaArrowUp,
        bg: "bg-[#E0FFFA]",
        color: "text-[#4CAF91]",
      };
    }

    if (percentage >= 40) {
      return {
        title: "Great progress!",
        text: "You're making steady progress toward your savings goal.",
        icon: FaPiggyBank,
        bg: "bg-[#C6EBFD]",
        color: "text-[#4F8FD8]",
      };
    }

    return {
      title: "Keep going!",
      text: "Every small saving brings you closer to your goal.",
      icon: FaCoins,
      bg: "bg-[#FCE2DA]",
      color: "text-[#EF99B4]",
    };
  };

  const status = getSavingsStatus();
  const StatusIcon = status.icon;

  return (
    <div className="mx-auto w-full max-w-7xl py-6">

      {/* HERO */}

      <motion.section
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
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
            Build Your Future ✨
          </p>

          <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
            Your Savings 💰
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/75">
            Turn small savings into big progress. Track your
            savings and stay focused on your financial goals.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md">
              <p className="text-[10px] uppercase tracking-wider text-white/60">
                Monthly Income
              </p>
              <p className="mt-1 text-lg font-extrabold">
                {formatCurrency(income)}
              </p>
            </div>

            <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md">
              <p className="text-[10px] uppercase tracking-wider text-white/60">
                Monthly Expenses
              </p>
              <p className="mt-1 text-lg font-extrabold">
                {formatCurrency(expenses)}
              </p>
            </div>

            <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md">
              <p className="text-[10px] uppercase tracking-wider text-white/60">
                Available Savings
              </p>
              <p className="mt-1 text-lg font-extrabold">
                {formatCurrency(savings)}
              </p>
            </div>

            <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md">
              <p className="text-[10px] uppercase tracking-wider text-white/60">
                Progress
              </p>
              <p className="mt-1 text-lg font-extrabold">
                {Math.round(percentage)}%
              </p>
            </div>
          </div>
        </div>
      </motion.section>

      {/* MAIN CONTENT */}

      <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">

        {/* SAVINGS PROGRESS */}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="rounded-[28px] border border-white/80 bg-white/70 p-6 shadow-lg backdrop-blur-xl sm:p-8"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E0FFFA] text-[#4CAF91]">
              <FaPiggyBank />
            </div>

            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF]">
                Savings Progress
              </p>

              <h2 className="text-xl font-extrabold text-[#374151]">
                {formatCurrency(savings)}
              </h2>
            </div>
          </div>

          {/* Circular Progress */}

          <div className="mt-8 flex justify-center">
            <div className="relative flex h-56 w-56 items-center justify-center">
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
                  stroke="#6FCF97"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray="264"
                  initial={{ strokeDashoffset: 264 }}
                  animate={{
                    strokeDashoffset:
                      264 - (264 * percentage) / 100,
                  }}
                  transition={{
                    duration: 1.3,
                    ease: "easeOut",
                  }}
                />
              </svg>

              <div className="absolute text-center">
                <p className="text-4xl font-extrabold text-[#374151]">
                  {Math.round(percentage)}%
                </p>

                <p className="mt-1 text-xs text-[#9CA3AF]">
                  goal completed
                </p>
              </div>
            </div>
          </div>

          {/* Goal Information */}

          <div className="mt-7 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[#E0FFFA]/80 p-4">
              <div className="flex items-center gap-2 text-[#4CAF91]">
                <FaPiggyBank className="text-xs" />
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Saved
                </span>
              </div>

              <p className="mt-2 text-lg font-extrabold text-[#374151]">
                {formatCurrency(savings)}
              </p>
            </div>

            <div className="rounded-2xl bg-[#C6EBFD]/70 p-4">
              <div className="flex items-center gap-2 text-[#4F8FD8]">
                <FaBullseye className="text-xs" />
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Goal
                </span>
              </div>

              <p className="mt-2 text-lg font-extrabold text-[#374151]">
                {formatCurrency(goal)}
              </p>
            </div>
          </div>

          {/* Remaining */}

          {goal > 0 && percentage < 100 && (
            <div className="mt-4 rounded-2xl bg-gradient-to-r from-[#FCE2DA] to-[#E0FFFA] p-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF]">
                Still needed
              </p>

              <p className="mt-1 text-xl font-extrabold text-[#374151]">
                {formatCurrency(remainingGoal)}
              </p>
            </div>
          )}

          {goal > 0 && percentage >= 100 && (
            <div className="mt-4 rounded-2xl bg-gradient-to-r from-[#FFF8D9] to-[#E0FFFA] p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#D8AE22] shadow-sm">
                  <FaTrophy />
                </div>

                <div>
                  <p className="text-xs font-extrabold text-[#374151]">
                    Savings goal achieved! 🎉
                  </p>

                  <p className="mt-1 text-[10px] text-[#6B7280]">
                    You're doing an amazing job with your money.
                  </p>
                </div>
              </div>
            </div>
          )}
        </motion.div>

        {/* GOAL SETTINGS */}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="rounded-[28px] border border-white/80 bg-white/70 p-6 shadow-lg backdrop-blur-xl sm:p-8"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FCE2DA] text-[#EF99B4]">
                <FaBullseye />
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF]">
                  Goal Planner
                </p>

                <h2 className="text-xl font-extrabold text-[#374151]">
                  Savings Goal
                </h2>
              </div>
            </div>

            {!isEditing && (
              <button
                type="button"
                disabled={loadingData || isSaving}
                onClick={() => {
                  setGoalInput(goal > 0 ? String(goal) : "");
                  setMessage("");
                  setIsEditing(true);
                }}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#7AACEB] shadow-sm hover:bg-[#C6EBFD] disabled:opacity-50"
                aria-label="Edit savings goal"
              >
                <FaEdit />
              </button>
            )}
          </div>

          {!isEditing && (
            <div className="mt-8">
              <div className="rounded-3xl bg-gradient-to-br from-[#FCE2DA] via-[#E0FFFA] to-[#C6EBFD] p-6">
                <p className="text-xs font-semibold text-[#6B7280]">
                  Your target
                </p>

                <p className="mt-2 text-3xl font-extrabold text-[#374151]">
                  {formatCurrency(goal)}
                </p>

                <p className="mt-2 text-xs leading-5 text-[#6B7280]">
                  Set a realistic target and let small
                  consistent savings take you there.
                </p>
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                disabled={loadingData || isSaving}
                onClick={() => {
                  setGoalInput(goal > 0 ? String(goal) : "");
                  setMessage("");
                  setIsEditing(true);
                }}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#7AACEB] to-[#9D8FE8] px-5 py-4 text-sm font-extrabold text-white shadow-lg disabled:opacity-50"
              >
                <FaEdit />
                {goal > 0 ? "Update Savings Goal" : "Set Savings Goal"}
              </motion.button>
            </div>
          )}

          {isEditing && (
            <form onSubmit={handleSaveGoal} className="mt-7">
              <label className="mb-2 block text-xs font-bold text-[#6B7280]">
                Savings Goal Amount
              </label>

              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-extrabold text-[#7AACEB]">
                  ₹
                </span>

                <input
                  type="number"
                  min="1"
                  max="100000000"
                  step="1"
                  value={goalInput}
                  disabled={isSaving}
                  onChange={(event) => {
                    setGoalInput(event.target.value);
                    setMessage("");
                  }}
                  placeholder="Example: 50000"
                  className="w-full rounded-2xl border border-[#E5E7EB] bg-white px-4 py-4 pl-10 text-lg font-bold text-[#374151] outline-none placeholder:text-[#C4C7CD] focus:border-[#7AACEB] focus:ring-4 focus:ring-[#7AACEB]/10 disabled:opacity-60"
                />
              </div>

              {/* Quick Goals */}

              {quickGoals.length > 0 && (
                <div className="mt-4">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF]">
                    Quick suggestions
                  </p>

                  <div className="grid grid-cols-3 gap-2">
                    {quickGoals.map((item) => (
                      <button
                        type="button"
                        key={item.label}
                        disabled={isSaving}
                        onClick={() => {
                          setGoalInput(String(item.amount));
                          setMessage("");
                        }}
                        className="rounded-xl border border-[#E5E7EB] bg-white px-2 py-3 hover:border-[#7AACEB] hover:bg-[#C6EBFD]/30 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <p className="text-xs font-extrabold text-[#374151]">
                          {item.label}
                        </p>

                        <p className="mt-1 text-[9px] text-[#9CA3AF]">
                          {formatCurrency(item.amount)}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {message && (
                <motion.p
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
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
                  disabled={isSaving}
                  onClick={() => {
                    setIsEditing(false);
                    setMessage("");
                    setGoalInput(goal > 0 ? String(goal) : "");
                  }}
                  className="flex-1 rounded-2xl border border-[#E5E7EB] bg-white px-4 py-4 text-sm font-bold text-[#6B7280] hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel
                </button>

                <motion.button
                  whileHover={{ scale: isSaving ? 1 : 1.02 }}
                  whileTap={{ scale: isSaving ? 1 : 0.97 }}
                  type="submit"
                  disabled={isSaving || loadingData}
                  className="flex flex-[1.5] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#7AACEB] to-[#9D8FE8] px-4 py-4 text-sm font-extrabold text-white shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSaving ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <FaCheck />
                      Save Goal
                    </>
                  )}
                </motion.button>
              </div>
            </form>
          )}
        </motion.div>
      </section>

      {/* STATUS */}

      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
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
              Savings Status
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
              Still Needed
            </p>

            <p className="mt-1 text-xl font-extrabold text-[#374151]">
              {formatCurrency(remainingGoal)}
            </p>
          </div>
        </div>
      </motion.section>

      {/* SAVING TIP */}

      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45 }}
        className="mt-6 overflow-hidden rounded-[28px] border border-white/80 bg-gradient-to-r from-[#E0FFFA] via-[#C6EBFD] to-[#FCE2DA] p-6 shadow-lg"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <motion.div
            animate={{
              y: [0, -5, 0],
              rotate: [0, 4, -4, 0],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
            }}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-[#7AACEB] shadow-sm"
          >
            <FaLightbulb />
          </motion.div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#7AACEB]">
              Smart Saving Tip ✨
            </p>

            <p className="mt-1 text-sm font-bold leading-6 text-[#374151]">
              {percentage >= 100
                ? "You've reached your goal! Consider creating a new goal to keep your savings journey going."
                : percentage >= 75
                ? "You're almost there! Avoid unnecessary purchases and protect the progress you've already made."
                : income <= 0
                ? "Add your monthly income first so SpendWise can help you create a realistic savings target."
                : "Try saving a small fixed amount every time you receive money. Consistency matters more than the amount."}
            </p>
          </div>
        </div>
      </motion.section>
    </div>
  );
};

export default Savings;
