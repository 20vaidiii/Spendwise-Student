
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

import {
  FaMoneyBillWave,
  FaWallet,
  FaPiggyBank,
  FaGraduationCap,
  FaBriefcase,
  FaUsers,
  FaGift,
  FaPlus,
  FaCheckCircle,
  FaArrowUp,
  FaChartLine,
} from "react-icons/fa";

import { useAuth } from "../../context/AuthContext";
import { useExpenses } from "../../context/ExpenseContext";

const Income = () => {
  const { user } = useAuth();

  const {
    loadingData,
    monthlyIncome,
    incomeSource,
    updateIncomeDetails,
    totalExpenses,
    monthlyExpenses,
    currentSavings,
  } = useExpenses();

  const [income, setIncome] = useState("");
  const [source, setSource] = useState("Parents / Family");

  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const savedTimerRef = useRef(null);

  // =========================================
  // SYNC VALUES AFTER MONGODB DATA LOADS
  // =========================================

  useEffect(() => {
    if (loadingData) return;

    setIncome(
      monthlyIncome > 0 ? String(monthlyIncome) : ""
    );

    setSource(incomeSource || "Parents / Family");
  }, [loadingData, monthlyIncome, incomeSource]);

  // =========================================
  // CLEANUP SUCCESS MESSAGE TIMER
  // =========================================

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) {
        clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  // =========================================
  // INCOME SOURCES
  // =========================================

  const incomeSources = [
    {
      name: "Parents / Family",
      icon: FaUsers,
      description: "Monthly pocket money or family support",
      color: "#7AACEB",
      bg: "#C6EBFD",
    },
    {
      name: "Part-time Work",
      icon: FaBriefcase,
      description: "Income from part-time jobs or freelance work",
      color: "#9D8FE8",
      bg: "#EDE9FE",
    },
    {
      name: "Scholarship",
      icon: FaGraduationCap,
      description: "Scholarship or educational financial support",
      color: "#6FCF97",
      bg: "#E0FFFA",
    },
    {
      name: "Gift",
      icon: FaGift,
      description: "Money received as gifts",
      color: "#EF99B4",
      bg: "#FCE2DA",
    },
  ];

  // =========================================
  // FORMAT CURRENCY
  // =========================================

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number(amount) || 0);
  };

  // =========================================
  // SAVE INCOME AND SOURCE TO MONGODB
  // =========================================

  const handleSaveIncome = async (event) => {
    event.preventDefault();

    if (saving || loadingData) return;

    const numericIncome = Number(income);

    if (
      income.trim() === "" ||
      !Number.isFinite(numericIncome) ||
      numericIncome <= 0
    ) {
      setError("Please enter a valid monthly income.");
      setSaved(false);
      return;
    }

    setSaving(true);
    setError("");
    setSaved(false);

    if (savedTimerRef.current) {
      clearTimeout(savedTimerRef.current);
      savedTimerRef.current = null;
    }

    try {
      const result = await updateIncomeDetails(
        numericIncome,
        source
      );

      if (!result?.success) {
        setError(
          result?.message ||
            "Unable to update income details. Please try again."
        );
        return;
      }

      setError("");
      setSaved(true);

      savedTimerRef.current = setTimeout(() => {
        setSaved(false);
        savedTimerRef.current = null;
      }, 3000);
    } catch (saveError) {
      console.error("Income page saving error:", saveError);

      setError(
        saveError.message ||
          "Unable to save income details. Please try again."
      );

      setSaved(false);
    } finally {
      setSaving(false);
    }
  };

  // =========================================
  // MONTHLY EXPENSE PERCENTAGE
  // =========================================

  const expensePercentage =
    monthlyIncome > 0
      ? (monthlyExpenses / monthlyIncome) * 100
      : 0;

  const progressWidth = Math.min(
    Math.max(expensePercentage, 0),
    100
  );

  return (
    <div className="mx-auto w-full max-w-7xl py-6">

      {/* =========================================
          HERO
      ========================================== */}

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
            ease: "easeInOut",
          }}
          className="absolute -right-16 -top-16 h-52 w-52 rounded-full bg-white/10"
        />

        <motion.div
          animate={{
            x: [0, 25, 0],
            y: [0, -15, 0],
          }}
          transition={{
            duration: 6,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-white/10"
        />

        <div className="relative z-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">

            <div>
              <div className="mb-3 flex items-center gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
                  <FaMoneyBillWave />
                </div>

                <span className="text-xs font-bold uppercase tracking-[0.18em] text-white/70">
                  Income Manager
                </span>
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                Manage Your Income 💰
              </h1>

              <p className="mt-2 max-w-xl text-sm leading-6 text-white/75">
                Hi {user?.name || "there"}! Tell SpendWise how much
                money you receive each month so we can help you
                understand your spending and savings.
              </p>
            </div>

            <motion.div
              animate={{ y: [0, -7, 0] }}
              transition={{
                duration: 3,
                repeat: Infinity,
              }}
              className="hidden text-7xl md:block"
            >
              💵
            </motion.div>
          </div>

          <div className="mt-7 inline-flex items-center gap-3 rounded-2xl border border-white/20 bg-white/10 px-5 py-3 backdrop-blur-md">
            <FaWallet className="text-white/80" />

            <div>
              <p className="text-[10px] uppercase tracking-wider text-white/60">
                Current Monthly Income
              </p>

              <p className="text-xl font-extrabold">
                {formatCurrency(monthlyIncome)}
              </p>
            </div>
          </div>
        </div>
      </motion.section>

      {/* =========================================
          SUMMARY CARDS
      ========================================== */}

      <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          whileHover={{ y: -5 }}
          className="rounded-[26px] border border-white/80 bg-white/70 p-5 shadow-lg backdrop-blur-xl"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#C6EBFD] text-[#4F8FD8]">
            <FaMoneyBillWave />
          </div>

          <p className="mt-5 text-xs font-medium text-[#9CA3AF]">
            Monthly Income
          </p>

          <p className="mt-1 text-2xl font-extrabold text-[#374151]">
            {formatCurrency(monthlyIncome)}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          whileHover={{ y: -5 }}
          className="rounded-[26px] border border-white/80 bg-white/70 p-5 shadow-lg backdrop-blur-xl"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FCE2DA] text-[#EF99B4]">
            <FaArrowUp />
          </div>

          <p className="mt-5 text-xs font-medium text-[#9CA3AF]">
            Total Expenses (All Time)
          </p>

          <p className="mt-1 text-2xl font-extrabold text-[#374151]">
            {formatCurrency(totalExpenses)}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          whileHover={{ y: -5 }}
          className="rounded-[26px] border border-white/80 bg-white/70 p-5 shadow-lg backdrop-blur-xl"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E0FFFA] text-[#4CAF91]">
            <FaPiggyBank />
          </div>

          <p className="mt-5 text-xs font-medium text-[#9CA3AF]">
            Available Savings
          </p>

          <p className="mt-1 text-2xl font-extrabold text-[#374151]">
            {formatCurrency(currentSavings)}
          </p>
        </motion.div>
      </section>

      {/* =========================================
          MAIN CONTENT
      ========================================== */}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_0.85fr]">

        {/* =====================================
            INCOME FORM
        ====================================== */}

        <motion.section
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="rounded-[28px] border border-white/80 bg-white/75 p-5 shadow-lg backdrop-blur-xl sm:p-7"
        >
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E0FFFA] text-[#4CAF91]">
              <FaPlus />
            </div>

            <div>
              <h2 className="text-xl font-extrabold text-[#374151]">
                Set Monthly Income
              </h2>

              <p className="text-xs text-[#9CA3AF]">
                Update the amount you receive every month.
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveIncome}>

            <label className="mb-2 block text-xs font-bold text-[#6B7280]">
              Monthly Income
            </label>

            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-extrabold text-[#7AACEB]">
                ₹
              </span>

              <input
                type="number"
                value={income}
                onChange={(event) => {
                  setIncome(event.target.value);
                  setError("");
                  setSaved(false);
                }}
                placeholder="Example: 10000"
                min="1"
                step="1"
                disabled={loadingData || saving}
                className="w-full rounded-2xl border border-[#E5E7EB] bg-white px-4 py-4 pl-10 text-lg font-bold text-[#374151] outline-none focus:border-[#7AACEB] focus:ring-4 focus:ring-[#7AACEB]/10 disabled:cursor-wait disabled:opacity-60"
              />
            </div>

            <p className="mt-2 text-[11px] text-[#9CA3AF]">
              Enter the total amount you expect to receive during a
              typical month.
            </p>

            <div className="mt-6">
              <label className="mb-3 block text-xs font-bold text-[#6B7280]">
                Main Income Source
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {incomeSources.map((item) => {
                  const Icon = item.icon;
                  const selected = source === item.name;

                  return (
                    <motion.button
                      key={item.name}
                      type="button"
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.98 }}
                      disabled={loadingData || saving}
                      onClick={() => {
                        setSource(item.name);
                        setSaved(false);
                        setError("");
                      }}
                      className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition-all disabled:cursor-wait disabled:opacity-60 ${
                        selected
                          ? "border-[#7AACEB] bg-[#C6EBFD]/40 shadow-sm"
                          : "border-[#E5E7EB] bg-white hover:border-[#C6EBFD]"
                      }`}
                    >
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                        style={{
                          backgroundColor: item.bg,
                          color: item.color,
                        }}
                      >
                        <Icon />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-extrabold text-[#374151]">
                          {item.name}
                        </p>

                        <p className="mt-0.5 text-[10px] leading-4 text-[#9CA3AF]">
                          {item.description}
                        </p>
                      </div>

                      {selected && (
                        <FaCheckCircle className="shrink-0 text-[#7AACEB]" />
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-5 rounded-2xl border border-[#EF99B4]/30 bg-[#FCE2DA] px-4 py-3 text-xs font-semibold text-[#C85D7B]"
              >
                {error}
              </motion.div>
            )}

            {saved && (
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mt-5 flex items-center gap-2 rounded-2xl border border-[#6FCF97]/30 bg-[#E0FFFA] px-4 py-3 text-xs font-bold text-[#4CAF91]"
              >
                <FaCheckCircle />
                Income details saved successfully!
              </motion.div>
            )}

            <motion.button
              whileHover={{ scale: saving ? 1 : 1.02, y: saving ? 0 : -2 }}
              whileTap={{ scale: saving ? 1 : 0.97 }}
              type="submit"
              disabled={loadingData || saving}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#7AACEB] to-[#9D8FE8] px-5 py-4 text-sm font-extrabold text-white shadow-lg disabled:cursor-wait disabled:opacity-60"
            >
              {saving ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Saving to MongoDB...
                </>
              ) : loadingData ? (
                "Loading Financial Data..."
              ) : (
                <>
                  <FaWallet />
                  Save Income Details
                </>
              )}
            </motion.button>
          </form>
        </motion.section>

        {/* =====================================
            MONEY OVERVIEW
        ====================================== */}

        <motion.section
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
          className="rounded-[28px] border border-white/80 bg-white/75 p-5 shadow-lg backdrop-blur-xl sm:p-7"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FCE2DA] text-[#EF99B4]">
              <FaChartLine />
            </div>

            <div>
              <h2 className="text-xl font-extrabold text-[#374151]">
                Money Overview
              </h2>

              <p className="text-xs text-[#9CA3AF]">
                How your income is being used this month.
              </p>
            </div>
          </div>

          <div className="mt-7">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-xs text-[#9CA3AF]">
                  Monthly income used
                </p>

                <p className="mt-1 text-3xl font-extrabold text-[#374151]">
                  {Math.round(expensePercentage)}%
                </p>
              </div>

              <div className="text-right">
                <p className="text-[10px] text-[#9CA3AF]">
                  This Month
                </p>

                <p className="text-sm font-extrabold text-[#374151]">
                  {formatCurrency(monthlyExpenses)}
                </p>
              </div>
            </div>

            <div className="mt-4 h-4 overflow-hidden rounded-full bg-[#F1F5F9]">
              <motion.div
                initial={{ width: 0 }}
                animate={{
                  width: `${progressWidth}%`,
                }}
                transition={{
                  duration: 1.2,
                  ease: "easeOut",
                }}
                className={`h-full rounded-full ${
                  expensePercentage >= 90
                    ? "bg-gradient-to-r from-[#EB5757] to-[#EF99B4]"
                    : expensePercentage >= 70
                    ? "bg-gradient-to-r from-[#F2C94C] to-[#EF99B4]"
                    : "bg-gradient-to-r from-[#7AACEB] to-[#9D8FE8]"
                }`}
              />
            </div>

            {monthlyIncome <= 0 && (
              <p className="mt-2 text-[10px] text-[#9CA3AF]">
                Add your monthly income to see your spending percentage.
              </p>
            )}

            {expensePercentage > 100 && (
              <p className="mt-2 text-[11px] font-semibold text-[#C85D7B]">
                Your monthly expenses are higher than your monthly income.
              </p>
            )}
          </div>

          <div className="mt-8 space-y-3">
            <div className="flex items-center justify-between rounded-2xl bg-[#E0FFFA] p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#4CAF91]">
                  <FaPiggyBank />
                </div>

                <span className="text-xs font-bold text-[#374151]">
                  Available Savings
                </span>
              </div>

              <span className="text-sm font-extrabold text-[#4CAF91]">
                {formatCurrency(currentSavings)}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-2xl bg-[#C6EBFD]/50 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#4F8FD8]">
                  <FaArrowUp />
                </div>

                <span className="text-xs font-bold text-[#374151]">
                  This Month's Expenses
                </span>
              </div>

              <span className="text-sm font-extrabold text-[#4F8FD8]">
                {formatCurrency(monthlyExpenses)}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-2xl bg-[#FCE2DA] p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#EF99B4]">
                  <FaMoneyBillWave />
                </div>

                <span className="text-xs font-bold text-[#374151]">
                  All-Time Expenses
                </span>
              </div>

              <span className="text-sm font-extrabold text-[#EF99B4]">
                {formatCurrency(totalExpenses)}
              </span>
            </div>
          </div>

          <div className="mt-6 rounded-2xl bg-gradient-to-r from-[#C6EBFD] to-[#E0FFFA] p-4">
            <p className="text-xs font-bold text-[#374151]">
              💡 Smart Tip
            </p>

            <p className="mt-1 text-[11px] leading-5 text-[#6B7280]">
              Try keeping your expenses below 70% of your monthly
              income. This gives you more room for savings and
              unexpected expenses.
            </p>
          </div>
        </motion.section>
      </div>

      {/* =========================================
          BOTTOM MESSAGE
      ========================================== */}

      <motion.section
        initial={{
          opacity: 0,
          y: 20,
        }}
        whileInView={{
          opacity: 1,
          y: 0,
        }}
        viewport={{
          once: true,
        }}
        className="mt-6 overflow-hidden rounded-[28px] border border-white/80 bg-gradient-to-r from-[#FCE2DA] via-[#E0FFFA] to-[#C6EBFD] p-6 shadow-lg"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#7AACEB]">
              Selected Income Source
            </p>

            <h3 className="mt-1 text-lg font-extrabold text-[#374151]">
              {source}
            </h3>

            <p className="mt-1 text-xs text-[#6B7280]">
              Your income details are saved to your SpendWise
              account and will be available when you log in again.
            </p>
          </div>

          <div className="text-4xl">
            🌱
          </div>
        </div>
      </motion.section>
    </div>
  );
};

export default Income;
