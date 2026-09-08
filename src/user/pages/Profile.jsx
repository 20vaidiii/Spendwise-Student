import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";

import {
  FaUserCircle,
  FaEnvelope,
  FaWallet,
  FaMoneyBillWave,
  FaPiggyBank,
  FaChartLine,
  FaCoins,
  FaFire,
  FaTrophy,
  FaBullseye,
  FaEdit,
  FaCheck,
  FaSignOutAlt,
  FaCalendarAlt,
  FaShieldAlt,
  FaAward,
  FaTimes,
  FaArrowRight,
  FaTrash,
  FaStar,
  FaLock,
  FaRocket,
} from "react-icons/fa";

import { useAuth } from "../../context/AuthContext";
import { useExpenses } from "../../context/ExpenseContext";

const Profile = () => {
  const navigate = useNavigate();

  const { user, logout } = useAuth();

  const {
    monthlyIncome,
    totalExpenses,
    currentSavings,
    savingsGoal,
    spendingScore,
    coins,
    streak,
    badges,
    resetUserData,
  } = useExpenses();

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || "");

  const [activeModal, setActiveModal] = useState(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  /* =========================================================
     SAVE PROFILE NAME
  ========================================================= */

  const handleSaveName = () => {
    const cleanName = name.trim();

    if (!cleanName) {
      setName(user?.name || "");
      setEditing(false);
      return;
    }

    try {
      const usersKey = "spendwise_users";
      const currentUserKey = "spendwise_current_user";

      const savedUsers = localStorage.getItem(usersKey);

      if (savedUsers) {
        const users = JSON.parse(savedUsers);

        const updatedUsers = users.map((savedUser) => {
          if (savedUser.id === user?.id) {
            return {
              ...savedUser,
              name: cleanName,
            };
          }

          return savedUser;
        });

        localStorage.setItem(
          usersKey,
          JSON.stringify(updatedUsers)
        );
      }

      const currentUser = {
        ...user,
        name: cleanName,
      };

      localStorage.setItem(
        currentUserKey,
        JSON.stringify(currentUser)
      );

      setEditing(false);

      window.location.reload();
    } catch (error) {
      console.error("Failed to update profile:", error);
    }
  };

  /* =========================================================
     RESET DATA
  ========================================================= */

  const handleResetData = () => {
    try {
      if (typeof resetUserData === "function") {
        resetUserData();
      } else if (user?.id) {
        localStorage.removeItem(
          `spendwise_data_${user.id}`
        );

        localStorage.removeItem(
          `spendwise_goals_${user.id}`
        );
      }

      setShowResetConfirm(false);

      window.location.reload();
    } catch (error) {
      console.error("Failed to reset data:", error);
    }
  };

  /* =========================================================
     HELPERS
  ========================================================= */

  const formatCurrency = (value) => {
    return `₹${Number(value || 0).toLocaleString("en-IN")}`;
  };

  const safeBadges = Array.isArray(badges) ? badges : [];

  const safeCoins = Number(coins || 0);

  const safeStreak = Number(streak || 0);

  const safeScore = Number(spendingScore || 0);

  const joinedDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "Recently";

  const expensePercentage =
    monthlyIncome > 0
      ? Math.min(
          (Number(totalExpenses || 0) /
            Number(monthlyIncome || 0)) *
            100,
          100
        )
      : 0;

  const savingsPercentage =
    savingsGoal > 0
      ? Math.min(
          (Number(currentSavings || 0) /
            Number(savingsGoal || 0)) *
            100,
          100
        )
      : 0;

  const getScoreMessage = () => {
    if (safeScore >= 80) {
      return "Excellent money management!";
    }

    if (safeScore >= 60) {
      return "You're doing a great job!";
    }

    if (safeScore >= 40) {
      return "There is room to improve.";
    }

    return "Let's build better money habits.";
  };

  const getStreakMessage = () => {
    if (safeStreak >= 30) {
      return "Amazing! You're on a legendary streak! 🔥";
    }

    if (safeStreak >= 14) {
      return "Fantastic consistency! Keep going! 🚀";
    }

    if (safeStreak >= 7) {
      return "One week strong! You're building a habit! 💪";
    }

    if (safeStreak >= 3) {
      return "Great start! Keep tracking every day!";
    }

    if (safeStreak === 1) {
      return "You've started your streak. Come back tomorrow!";
    }

    return "Start tracking your finances to begin your streak.";
  };

  /* =========================================================
     MODAL CONTENT
  ========================================================= */

  const closeModal = () => {
    setActiveModal(null);
  };

  /* =========================================================
     REUSABLE CLICKABLE CARD
  ========================================================= */

  const clickableCardClass =
    "cursor-pointer rounded-3xl border border-white/70 bg-white/80 p-5 shadow-lg backdrop-blur-xl transition-shadow hover:shadow-xl";

  return (
    <div className="mx-auto w-full max-w-7xl py-6">

      {/* =====================================================
          HERO SECTION
      ===================================================== */}

      <motion.section
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-[2rem] border border-white/70 bg-white/70 p-6 shadow-xl backdrop-blur-xl sm:p-8"
      >
        {/* Decorative blobs */}

        <motion.div
          animate={{
            x: [0, 20, 0],
            y: [0, 15, 0],
          }}
          transition={{
            duration: 7,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute -right-20 -top-20 h-52 w-52 rounded-full bg-[#C6EBFD]/50 blur-3xl"
        />

        <motion.div
          animate={{
            x: [0, -20, 0],
            y: [0, -10, 0],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute -bottom-20 -left-20 h-52 w-52 rounded-full bg-[#EF99B4]/20 blur-3xl"
        />

        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">

          {/* Profile */}

          <div className="flex flex-col items-center gap-5 sm:flex-row">

            <motion.div
              whileHover={{
                scale: 1.08,
                rotate: 3,
              }}
              whileTap={{
                scale: 0.95,
              }}
              className="relative flex h-28 w-28 shrink-0 cursor-pointer items-center justify-center rounded-[2rem] bg-gradient-to-br from-[#7AACEB] to-[#EF99B4] text-white shadow-xl"
            >
              <FaUserCircle className="text-[5rem]" />

              <div className="absolute -bottom-2 -right-2 flex h-9 w-9 items-center justify-center rounded-full border-4 border-white bg-[#6FCF97] text-white shadow-md">
                <FaCheck className="text-xs" />
              </div>
            </motion.div>

            <div className="text-center sm:text-left">

              <p className="text-sm font-semibold text-[#9CA3AF]">
                Welcome back 👋
              </p>

              {!editing ? (
                <h1 className="mt-1 text-3xl font-black text-[#374151] sm:text-4xl">
                  {user?.name || "Student"}
                  <span className="text-[#EF99B4]">.</span>
                </h1>
              ) : (
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={name}
                    onChange={(event) =>
                      setName(event.target.value)
                    }
                    placeholder="Enter your name"
                    className="rounded-xl border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-bold text-[#374151] outline-none focus:border-[#7AACEB] focus:ring-4 focus:ring-[#C6EBFD]/50"
                  />

                  <button
                    onClick={handleSaveName}
                    className="flex items-center justify-center gap-2 rounded-xl bg-[#6FCF97] px-4 py-2 text-sm font-bold text-white"
                  >
                    <FaCheck />
                    Save
                  </button>

                  <button
                    onClick={() => {
                      setName(user?.name || "");
                      setEditing(false);
                    }}
                    className="flex items-center justify-center gap-2 rounded-xl bg-[#F3F4F6] px-4 py-2 text-sm font-bold text-[#6B7280]"
                  >
                    <FaTimes />
                    Cancel
                  </button>
                </div>
              )}

              <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-sm text-[#6B7280] sm:justify-start">
                <FaEnvelope className="text-[#7AACEB]" />

                <span className="break-all">
                  {user?.email || "student@example.com"}
                </span>
              </div>

              <div className="mt-2 flex items-center justify-center gap-2 text-xs text-[#9CA3AF] sm:justify-start">
                <FaCalendarAlt />
                <span>
                  Member since {joinedDate}
                </span>
              </div>

            </div>
          </div>

          {/* Edit Button */}

          {!editing && (
            <motion.button
              whileHover={{
                scale: 1.04,
              }}
              whileTap={{
                scale: 0.96,
              }}
              onClick={() => setEditing(true)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#374151] px-5 py-3 text-sm font-bold text-white shadow-lg sm:w-auto"
            >
              <FaEdit />
              Edit Profile
            </motion.button>
          )}
        </div>
      </motion.section>

      {/* =====================================================
          QUICK ACTIONS
      ===================================================== */}

      <section className="mt-6">

        <div className="mb-4">
          <h2 className="text-xl font-black text-[#374151]">
            Quick Actions ✨
          </h2>

          <p className="text-sm text-[#9CA3AF]">
            Jump directly to your financial tools
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">

          {/* Income */}

          <motion.button
            whileHover={{
              y: -5,
              scale: 1.02,
            }}
            whileTap={{
              scale: 0.97,
            }}
            onClick={() => navigate("/income")}
            className="group rounded-3xl border border-white/70 bg-white/80 p-4 text-left shadow-lg backdrop-blur-xl"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E0FFFA] text-[#6FCF97]">
              <FaWallet />
            </div>

            <p className="mt-3 text-sm font-black text-[#374151]">
              Income
            </p>

            <p className="mt-1 text-xs text-[#9CA3AF]">
              Manage income
            </p>

            <FaArrowRight className="mt-3 text-xs text-[#6FCF97] transition-transform group-hover:translate-x-1" />
          </motion.button>

          {/* Expenses */}

          <motion.button
            whileHover={{
              y: -5,
              scale: 1.02,
            }}
            whileTap={{
              scale: 0.97,
            }}
            onClick={() => navigate("/expenses")}
            className="group rounded-3xl border border-white/70 bg-white/80 p-4 text-left shadow-lg backdrop-blur-xl"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FCE2DA] text-[#EF99B4]">
              <FaMoneyBillWave />
            </div>

            <p className="mt-3 text-sm font-black text-[#374151]">
              Expenses
            </p>

            <p className="mt-1 text-xs text-[#9CA3AF]">
              Track spending
            </p>

            <FaArrowRight className="mt-3 text-xs text-[#EF99B4] transition-transform group-hover:translate-x-1" />
          </motion.button>

          {/* Savings */}

          <motion.button
            whileHover={{
              y: -5,
              scale: 1.02,
            }}
            whileTap={{
              scale: 0.97,
            }}
            onClick={() => navigate("/savings")}
            className="group rounded-3xl border border-white/70 bg-white/80 p-4 text-left shadow-lg backdrop-blur-xl"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#C6EBFD] text-[#7AACEB]">
              <FaPiggyBank />
            </div>

            <p className="mt-3 text-sm font-black text-[#374151]">
              Savings
            </p>

            <p className="mt-1 text-xs text-[#9CA3AF]">
              Grow your savings
            </p>

            <FaArrowRight className="mt-3 text-xs text-[#7AACEB] transition-transform group-hover:translate-x-1" />
          </motion.button>

          {/* Goals */}

          <motion.button
            whileHover={{
              y: -5,
              scale: 1.02,
            }}
            whileTap={{
              scale: 0.97,
            }}
            onClick={() => navigate("/goals")}
            className="group rounded-3xl border border-white/70 bg-white/80 p-4 text-left shadow-lg backdrop-blur-xl"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF7D6] text-[#F2C94C]">
              <FaBullseye />
            </div>

            <p className="mt-3 text-sm font-black text-[#374151]">
              Goals
            </p>

            <p className="mt-1 text-xs text-[#9CA3AF]">
              Build your future
            </p>

            <FaArrowRight className="mt-3 text-xs text-[#F2C94C] transition-transform group-hover:translate-x-1" />
          </motion.button>

        </div>
      </section>

      {/* =====================================================
          FINANCIAL OVERVIEW
      ===================================================== */}

      <section className="mt-8">

        <div className="mb-4">
          <h2 className="text-xl font-black text-[#374151]">
            Financial Overview
          </h2>

          <p className="text-sm text-[#9CA3AF]">
            Your personal money snapshot
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

          {/* Income */}

          <motion.div
            whileHover={{
              y: -6,
              scale: 1.01,
            }}
            whileTap={{
              scale: 0.98,
            }}
            onClick={() => navigate("/income")}
            className={`${clickableCardClass}`}
          >
            <div className="flex items-center justify-between">

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E0FFFA] text-[#6FCF97]">
                <FaWallet />
              </div>

              <span className="rounded-full bg-[#E0FFFA] px-3 py-1 text-xs font-bold text-[#6FCF97]">
                Income
              </span>

            </div>

            <p className="mt-5 text-sm font-semibold text-[#9CA3AF]">
              Monthly Income
            </p>

            <h3 className="mt-1 text-2xl font-black text-[#374151]">
              {formatCurrency(monthlyIncome)}
            </h3>

            <p className="mt-2 text-xs font-semibold text-[#6FCF97]">
              Tap to manage →
            </p>
          </motion.div>

          {/* Expenses */}

          <motion.div
            whileHover={{
              y: -6,
              scale: 1.01,
            }}
            whileTap={{
              scale: 0.98,
            }}
            onClick={() => navigate("/expenses")}
            className={`${clickableCardClass}`}
          >
            <div className="flex items-center justify-between">

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FCE2DA] text-[#EF99B4]">
                <FaMoneyBillWave />
              </div>

              <span className="rounded-full bg-[#FCE2DA] px-3 py-1 text-xs font-bold text-[#EF99B4]">
                Spent
              </span>

            </div>

            <p className="mt-5 text-sm font-semibold text-[#9CA3AF]">
              Total Expenses
            </p>

            <h3 className="mt-1 text-2xl font-black text-[#374151]">
              {formatCurrency(totalExpenses)}
            </h3>

            <p className="mt-2 text-xs font-semibold text-[#EF99B4]">
              Tap to view expenses →
            </p>
          </motion.div>

          {/* Savings */}

          <motion.div
            whileHover={{
              y: -6,
              scale: 1.01,
            }}
            whileTap={{
              scale: 0.98,
            }}
            onClick={() => navigate("/savings")}
            className={`${clickableCardClass}`}
          >
            <div className="flex items-center justify-between">

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C6EBFD] text-[#7AACEB]">
                <FaPiggyBank />
              </div>

              <span className="rounded-full bg-[#C6EBFD] px-3 py-1 text-xs font-bold text-[#7AACEB]">
                Saved
              </span>

            </div>

            <p className="mt-5 text-sm font-semibold text-[#9CA3AF]">
              Current Savings
            </p>

            <h3 className="mt-1 text-2xl font-black text-[#374151]">
              {formatCurrency(currentSavings)}
            </h3>

            <p className="mt-2 text-xs font-semibold text-[#7AACEB]">
              Tap to manage savings →
            </p>
          </motion.div>

          {/* Spending Score */}

          <motion.button
            whileHover={{
              y: -6,
              scale: 1.01,
            }}
            whileTap={{
              scale: 0.98,
            }}
            onClick={() => setActiveModal("score")}
            className={`${clickableCardClass} text-left`}
          >
            <div className="flex items-center justify-between">

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF7D6] text-[#F2C94C]">
                <FaChartLine />
              </div>

              <span className="rounded-full bg-[#FFF7D6] px-3 py-1 text-xs font-bold text-[#C59B00]">
                Score
              </span>

            </div>

            <p className="mt-5 text-sm font-semibold text-[#9CA3AF]">
              Spending Score
            </p>

            <h3 className="mt-1 text-2xl font-black text-[#374151]">
              {Math.round(safeScore)}
              <span className="text-sm text-[#9CA3AF]">
                /100
              </span>
            </h3>

            <p className="mt-2 text-xs font-semibold text-[#C59B00]">
              Tap to understand score →
            </p>
          </motion.button>

        </div>
      </section>

      {/* =====================================================
          PROFILE + FINANCIAL HEALTH
      ===================================================== */}

      <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-3">

        {/* Account Information */}

        <motion.section
          initial={{
            opacity: 0,
            x: -20,
          }}
          animate={{
            opacity: 1,
            x: 0,
          }}
          className="rounded-3xl border border-white/70 bg-white/80 p-6 shadow-lg backdrop-blur-xl"
        >
          <div className="flex items-center gap-3">

            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#C6EBFD] text-[#7AACEB]">
              <FaShieldAlt />
            </div>

            <div>
              <h2 className="font-black text-[#374151]">
                Account Information
              </h2>

              <p className="text-xs text-[#9CA3AF]">
                Your SpendWise account
              </p>
            </div>

          </div>

          <div className="mt-6 space-y-4">

            <div className="rounded-2xl bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-[#9CA3AF]">
                Full Name
              </p>

              <p className="mt-1 break-words font-bold text-[#374151]">
                {user?.name || "Student"}
              </p>
            </div>

            <div className="rounded-2xl bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-[#9CA3AF]">
                Email Address
              </p>

              <p className="mt-1 break-all font-bold text-[#374151]">
                {user?.email || "student@example.com"}
              </p>
            </div>

            <div className="rounded-2xl bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-[#9CA3AF]">
                Account Status
              </p>

              <div className="mt-2 flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#6FCF97]" />

                <span className="text-sm font-bold text-[#6FCF97]">
                  Active Account
                </span>
              </div>
            </div>

          </div>
        </motion.section>

        {/* Financial Health */}

        <motion.section
          initial={{
            opacity: 0,
            y: 20,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          className="rounded-3xl border border-white/70 bg-white/80 p-6 shadow-lg backdrop-blur-xl xl:col-span-2"
        >
          <div className="flex items-center gap-3">

            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E0FFFA] text-[#6FCF97]">
              <FaChartLine />
            </div>

            <div>
              <h2 className="font-black text-[#374151]">
                Financial Health
              </h2>

              <p className="text-xs text-[#9CA3AF]">
                How you're managing your money
              </p>
            </div>

          </div>

          <div className="mt-6 space-y-6">

            {/* Expense Rate */}

            <div>

              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-bold text-[#374151]">
                  Income Used
                </span>

                <span className="text-sm font-black text-[#EF99B4]">
                  {Math.round(expensePercentage)}%
                </span>
              </div>

              <div className="h-3 overflow-hidden rounded-full bg-[#FCE2DA]">
                <motion.div
                  initial={{
                    width: 0,
                  }}
                  animate={{
                    width: `${expensePercentage}%`,
                  }}
                  transition={{
                    duration: 1,
                    ease: "easeOut",
                  }}
                  className="h-full rounded-full bg-gradient-to-r from-[#EF99B4] to-[#F7B6C8]"
                />
              </div>

              <p className="mt-2 text-xs text-[#9CA3AF]">
                {formatCurrency(totalExpenses)} spent from{" "}
                {formatCurrency(monthlyIncome)}
              </p>

            </div>

            {/* Savings Rate */}

            <div>

              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-bold text-[#374151]">
                  Savings Goal Progress
                </span>

                <span className="text-sm font-black text-[#7AACEB]">
                  {Math.round(savingsPercentage)}%
                </span>
              </div>

              <div className="h-3 overflow-hidden rounded-full bg-[#C6EBFD]">
                <motion.div
                  initial={{
                    width: 0,
                  }}
                  animate={{
                    width: `${savingsPercentage}%`,
                  }}
                  transition={{
                    duration: 1,
                    ease: "easeOut",
                  }}
                  className="h-full rounded-full bg-gradient-to-r from-[#7AACEB] to-[#9DD7F2]"
                />
              </div>

              <p className="mt-2 text-xs text-[#9CA3AF]">
                {formatCurrency(currentSavings)} saved toward{" "}
                {formatCurrency(savingsGoal)}
              </p>

            </div>

            {/* Score */}

            <button
              onClick={() => setActiveModal("score")}
              className="w-full rounded-2xl bg-gradient-to-r from-[#E0FFFA] via-white to-[#C6EBFD] p-4 text-left transition-transform hover:scale-[1.01]"
            >

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

                <div>
                  <p className="text-xs font-semibold text-[#9CA3AF]">
                    Money Management Score
                  </p>

                  <p className="mt-1 text-sm font-black text-[#374151]">
                    {getScoreMessage()}
                  </p>
                </div>

                <div className="flex items-center gap-2">

                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-lg font-black text-[#7AACEB] shadow-sm">
                    {Math.round(safeScore)}
                  </div>

                  <span className="text-xs font-bold text-[#9CA3AF]">
                    / 100
                  </span>

                </div>

              </div>

            </button>

          </div>
        </motion.section>

      </div>

      {/* =====================================================
          ACHIEVEMENTS
      ===================================================== */}

      <motion.section
        initial={{
          opacity: 0,
          y: 20,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        className="mt-8 rounded-3xl border border-white/70 bg-white/80 p-6 shadow-lg backdrop-blur-xl"
      >

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

          <div className="flex items-center gap-3">

            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF7D6] text-[#F2C94C]">
              <FaTrophy />
            </div>

            <div>
              <h2 className="font-black text-[#374151]">
                Achievements
              </h2>

              <p className="text-xs text-[#9CA3AF]">
                Your financial progress & rewards
              </p>
            </div>

          </div>

          {/* Coins Button */}

          <motion.button
            whileHover={{
              scale: 1.05,
            }}
            whileTap={{
              scale: 0.95,
            }}
            onClick={() => setActiveModal("coins")}
            className="flex items-center justify-center gap-2 rounded-2xl bg-[#FFF7D6] px-4 py-2"
          >
            <FaCoins className="text-[#F2C94C]" />

            <span className="text-sm font-black text-[#374151]">
              {safeCoins} Coins
            </span>

            <FaArrowRight className="text-xs text-[#C59B00]" />
          </motion.button>

        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">

          {/* =================================================
              STREAK
          ================================================= */}

          <motion.button
            whileHover={{
              y: -6,
              scale: 1.02,
            }}
            whileTap={{
              scale: 0.97,
            }}
            onClick={() => setActiveModal("streak")}
            className="group rounded-2xl bg-[#FCE2DA] p-5 text-left"
          >

            <div className="flex items-center justify-between">

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#EF99B4] shadow-sm">
                <FaFire />
              </div>

              <span className="text-2xl font-black text-[#374151]">
                {safeStreak}
              </span>

            </div>

            <h3 className="mt-4 font-black text-[#374151]">
              Day Streak 🔥
            </h3>

            <p className="mt-1 text-xs text-[#6B7280]">
              Keep tracking your spending every day.
            </p>

            <div className="mt-4 flex items-center gap-2 text-xs font-black text-[#EF99B4]">
              View streak
              <FaArrowRight className="transition-transform group-hover:translate-x-1" />
            </div>

          </motion.button>

          {/* =================================================
              GOALS
          ================================================= */}

          <motion.button
            whileHover={{
              y: -6,
              scale: 1.02,
            }}
            whileTap={{
              scale: 0.97,
            }}
            onClick={() => navigate("/goals")}
            className="group rounded-2xl bg-[#C6EBFD] p-5 text-left"
          >

            <div className="flex items-center justify-between">

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#7AACEB] shadow-sm">
                <FaBullseye />
              </div>

              <span className="text-2xl font-black text-[#374151]">
                {Math.round(savingsPercentage)}%
              </span>

            </div>

            <h3 className="mt-4 font-black text-[#374151]">
              Savings Progress
            </h3>

            <p className="mt-1 text-xs text-[#6B7280]">
              Stay consistent with your savings goals.
            </p>

            <div className="mt-4 flex items-center gap-2 text-xs font-black text-[#7AACEB]">
              Open goals
              <FaArrowRight className="transition-transform group-hover:translate-x-1" />
            </div>

          </motion.button>

          {/* =================================================
              BADGES
          ================================================= */}

          <motion.button
            whileHover={{
              y: -6,
              scale: 1.02,
            }}
            whileTap={{
              scale: 0.97,
            }}
            onClick={() => setActiveModal("badges")}
            className="group rounded-2xl bg-[#E0FFFA] p-5 text-left sm:col-span-2 lg:col-span-1"
          >

            <div className="flex items-center justify-between">

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#6FCF97] shadow-sm">
                <FaAward />
              </div>

              <span className="text-2xl font-black text-[#374151]">
                {safeBadges.length}
              </span>

            </div>

            <h3 className="mt-4 font-black text-[#374151]">
              Badges Earned
            </h3>

            <p className="mt-1 text-xs text-[#6B7280]">
              Complete challenges to unlock more badges.
            </p>

            <div className="mt-4 flex items-center gap-2 text-xs font-black text-[#6FCF97]">
              View badges
              <FaArrowRight className="transition-transform group-hover:translate-x-1" />
            </div>

          </motion.button>

        </div>

        {/* Badge List */}

        {safeBadges.length > 0 && (
          <div className="mt-6 border-t border-[#E5E7EB] pt-6">

            <h3 className="mb-4 text-sm font-black text-[#374151]">
              Your Badges 🏆
            </h3>

            <div className="flex flex-wrap gap-3">

              {safeBadges.map((badge, index) => (
                <motion.button
                  key={`${badge}-${index}`}
                  initial={{
                    opacity: 0,
                    scale: 0.8,
                  }}
                  animate={{
                    opacity: 1,
                    scale: 1,
                  }}
                  transition={{
                    delay: index * 0.08,
                  }}
                  whileHover={{
                    scale: 1.05,
                    y: -2,
                  }}
                  onClick={() => setActiveModal("badges")}
                  className="flex items-center gap-2 rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3 shadow-sm"
                >
                  <FaTrophy className="text-[#F2C94C]" />

                  <span className="text-sm font-bold text-[#374151]">
                    {typeof badge === "string"
                      ? badge
                      : badge?.name || "Achievement"}
                  </span>
                </motion.button>
              ))}

            </div>

          </div>
        )}

      </motion.section>

      {/* =====================================================
          PERSONAL INSIGHT
      ===================================================== */}

      <motion.section
        initial={{
          opacity: 0,
          y: 20,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        className="mt-8 overflow-hidden rounded-3xl border border-white/70 bg-gradient-to-r from-[#7AACEB] via-[#9DC7EE] to-[#EF99B4] p-[1px] shadow-xl"
      >

        <div className="rounded-[1.4rem] bg-white/90 p-6 backdrop-blur-xl sm:p-7">

          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">

            <motion.div
              animate={{
                rotate: [0, 8, -8, 0],
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
              }}
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7AACEB] to-[#EF99B4] text-2xl text-white shadow-lg"
            >
              💡
            </motion.div>

            <div>

              <p className="text-xs font-black uppercase tracking-wider text-[#7AACEB]">
                Personal Insight
              </p>

              <h2 className="mt-1 text-lg font-black text-[#374151]">
                {safeScore >= 80
                  ? "You're building excellent financial habits! 🌟"
                  : safeScore >= 60
                  ? "You're on the right financial track! 💪"
                  : "Small changes can make a big difference! 🌱"}
              </h2>

              <p className="mt-2 text-sm leading-6 text-[#6B7280]">
                {Number(totalExpenses || 0) === 0
                  ? "Start adding your expenses to understand your spending patterns and improve your financial planning."
                  : Number(currentSavings || 0) > 0
                  ? `You've saved ${formatCurrency(
                      currentSavings
                    )} so far. Keep tracking your expenses and stay consistent with your savings goals.`
                  : "Try setting aside a small amount from your monthly income before spending. Consistent saving is more important than saving a large amount at once."}
              </p>

            </div>

          </div>

        </div>

      </motion.section>

      {/* =====================================================
          ACCOUNT CONTROLS
      ===================================================== */}

      <motion.section
        initial={{
          opacity: 0,
          y: 20,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        className="mt-8 rounded-3xl border border-white/70 bg-white/80 p-6 shadow-lg backdrop-blur-xl"
      >

        <div className="flex items-center gap-3">

          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F8FAFC] text-[#6B7280]">
            <FaShieldAlt />
          </div>

          <div>
            <h2 className="font-black text-[#374151]">
              Account Controls
            </h2>

            <p className="text-xs text-[#9CA3AF]">
              Manage your SpendWise account
            </p>
          </div>

        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">

          {/* Reset */}

          <motion.button
            whileHover={{
              y: -3,
            }}
            whileTap={{
              scale: 0.98,
            }}
            onClick={() => setShowResetConfirm(true)}
            className="flex items-center justify-between rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-left"
          >

            <div className="flex items-center gap-3">

              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#EB5757]">
                <FaTrash />
              </div>

              <div>
                <p className="text-sm font-black text-[#374151]">
                  Reset Financial Data
                </p>

                <p className="text-xs text-[#9CA3AF]">
                  Clear expenses, savings and goals
                </p>
              </div>

            </div>

            <FaArrowRight className="text-[#EB5757]" />

          </motion.button>

          {/* Logout */}

          <motion.button
            whileHover={{
              y: -3,
            }}
            whileTap={{
              scale: 0.98,
            }}
            onClick={logout}
            className="flex items-center justify-between rounded-2xl border border-[#E5E7EB] bg-white p-4 text-left shadow-sm"
          >

            <div className="flex items-center gap-3">

              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FCE2DA] text-[#EB5757]">
                <FaSignOutAlt />
              </div>

              <div>
                <p className="text-sm font-black text-[#374151]">
                  Logout
                </p>

                <p className="text-xs text-[#9CA3AF]">
                  Sign out of your account
                </p>
              </div>

            </div>

            <FaArrowRight className="text-[#9CA3AF]" />

          </motion.button>

        </div>

      </motion.section>

      {/* =====================================================
          STREAK / COINS / BADGES / SCORE MODALS
      ===================================================== */}

      <AnimatePresence>

        {activeModal && (
          <motion.div
            initial={{
              opacity: 0,
            }}
            animate={{
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            onClick={closeModal}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
          >

            <motion.div
              initial={{
                opacity: 0,
                scale: 0.9,
                y: 20,
              }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
              }}
              exit={{
                opacity: 0,
                scale: 0.9,
                y: 20,
              }}
              onClick={(event) =>
                event.stopPropagation()
              }
              className="relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-[2rem] bg-white p-6 shadow-2xl sm:p-8"
            >

              {/* Close */}

              <button
                onClick={closeModal}
                className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-[#F3F4F6] text-[#6B7280] transition hover:bg-[#E5E7EB]"
              >
                <FaTimes />
              </button>

              {/* =================================================
                  STREAK MODAL
              ================================================= */}

              {activeModal === "streak" && (
                <div className="text-center">

                  <motion.div
                    animate={{
                      scale: [1, 1.08, 1],
                    }}
                    transition={{
                      duration: 1.5,
                      repeat: Infinity,
                    }}
                    className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-[#FCE2DA] text-4xl text-[#EF99B4]"
                  >
                    🔥
                  </motion.div>

                  <h2 className="mt-5 text-2xl font-black text-[#374151]">
                    {safeStreak} Day Streak
                  </h2>

                  <p className="mt-2 text-sm text-[#6B7280]">
                    {getStreakMessage()}
                  </p>

                  <div className="mt-6 rounded-3xl bg-gradient-to-r from-[#FCE2DA] to-[#FFF7D6] p-6">

                    <p className="text-xs font-bold uppercase tracking-wider text-[#9CA3AF]">
                      Current Streak
                    </p>

                    <p className="mt-2 text-5xl font-black text-[#EF99B4]">
                      {safeStreak}
                    </p>

                    <p className="mt-1 text-sm font-bold text-[#6B7280]">
                      consecutive days
                    </p>

                  </div>

                  <div className="mt-5 grid grid-cols-3 gap-3">

                    {[7, 14, 30].map((target) => {

                      const reached =
                        safeStreak >= target;

                      return (
                        <div
                          key={target}
                          className={`rounded-2xl p-3 ${
                            reached
                              ? "bg-[#E0FFFA]"
                              : "bg-[#F8FAFC]"
                          }`}
                        >

                          <div className="flex justify-center">
                            {reached ? (
                              <FaCheck className="text-[#6FCF97]" />
                            ) : (
                              <FaLock className="text-[#9CA3AF]" />
                            )}
                          </div>

                          <p className="mt-2 text-xs font-black text-[#374151]">
                            {target} Days
                          </p>

                        </div>
                      );
                    })}

                  </div>

                  <button
                    onClick={closeModal}
                    className="mt-6 w-full rounded-2xl bg-[#EF99B4] px-5 py-3 text-sm font-black text-white"
                  >
                    Keep Going 🔥
                  </button>

                </div>
              )}

              {/* =================================================
                  COINS MODAL
              ================================================= */}

              {activeModal === "coins" && (
                <div className="text-center">

                  <motion.div
                    animate={{
                      y: [0, -8, 0],
                      rotate: [0, 5, -5, 0],
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                    }}
                    className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-[#FFF7D6] text-4xl text-[#F2C94C]"
                  >
                    <FaCoins />
                  </motion.div>

                  <h2 className="mt-5 text-2xl font-black text-[#374151]">
                    Your Coins
                  </h2>

                  <p className="mt-2 text-sm text-[#6B7280]">
                    Earn coins by building better financial habits.
                  </p>

                  <div className="mt-6 rounded-3xl bg-[#FFF7D6] p-6">

                    <p className="text-xs font-bold uppercase tracking-wider text-[#9CA3AF]">
                      Available Coins
                    </p>

                    <p className="mt-2 text-5xl font-black text-[#C59B00]">
                      {safeCoins}
                    </p>

                    <p className="mt-1 text-sm font-bold text-[#6B7280]">
                      SpendWise reward points
                    </p>

                  </div>

                  <div className="mt-5 space-y-3 text-left">

                    <div className="flex items-center gap-3 rounded-2xl bg-[#F8FAFC] p-4">
                      <FaFire className="text-[#EF99B4]" />

                      <div>
                        <p className="text-sm font-black text-[#374151]">
                          Maintain streaks
                        </p>

                        <p className="text-xs text-[#9CA3AF]">
                          Keep tracking regularly
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 rounded-2xl bg-[#F8FAFC] p-4">
                      <FaBullseye className="text-[#7AACEB]" />

                      <div>
                        <p className="text-sm font-black text-[#374151]">
                          Complete goals
                        </p>

                        <p className="text-xs text-[#9CA3AF]">
                          Reach your savings targets
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 rounded-2xl bg-[#F8FAFC] p-4">
                      <FaTrophy className="text-[#F2C94C]" />

                      <div>
                        <p className="text-sm font-black text-[#374151]">
                          Unlock achievements
                        </p>

                        <p className="text-xs text-[#9CA3AF]">
                          Earn badges through progress
                        </p>
                      </div>
                    </div>

                  </div>

                </div>
              )}

              {/* =================================================
                  BADGES MODAL
              ================================================= */}

              {activeModal === "badges" && (
                <div>

                  <div className="text-center">

                    <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-[#E0FFFA] text-4xl text-[#6FCF97]">
                      <FaAward />
                    </div>

                    <h2 className="mt-5 text-2xl font-black text-[#374151]">
                      Your Achievements
                    </h2>

                    <p className="mt-2 text-sm text-[#6B7280]">
                      You've earned {safeBadges.length} badge
                      {safeBadges.length === 1 ? "" : "s"}.
                    </p>

                  </div>

                  {safeBadges.length > 0 ? (
                    <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">

                      {safeBadges.map((badge, index) => {

                        const badgeName =
                          typeof badge === "string"
                            ? badge
                            : badge?.name ||
                              "Achievement";

                        return (
                          <motion.div
                            key={`${badgeName}-${index}`}
                            initial={{
                              opacity: 0,
                              scale: 0.8,
                            }}
                            animate={{
                              opacity: 1,
                              scale: 1,
                            }}
                            transition={{
                              delay: index * 0.08,
                            }}
                            className="rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] p-4"
                          >

                            <div className="flex items-center gap-3">

                              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF7D6] text-[#F2C94C]">
                                <FaTrophy />
                              </div>

                              <div>
                                <p className="text-sm font-black text-[#374151]">
                                  {badgeName}
                                </p>

                                <p className="text-xs text-[#9CA3AF]">
                                  Achievement unlocked 🏆
                                </p>
                              </div>

                            </div>

                          </motion.div>
                        );
                      })}

                    </div>
                  ) : (
                    <div className="mt-6 rounded-3xl bg-[#F8FAFC] p-8 text-center">

                      <FaLock className="mx-auto text-3xl text-[#9CA3AF]" />

                      <p className="mt-4 font-black text-[#374151]">
                        No badges yet
                      </p>

                      <p className="mt-2 text-sm text-[#9CA3AF]">
                        Keep tracking your finances and complete challenges to unlock achievements.
                      </p>

                    </div>
                  )}

                  <button
                    onClick={closeModal}
                    className="mt-6 w-full rounded-2xl bg-[#6FCF97] px-5 py-3 text-sm font-black text-white"
                  >
                    Awesome! 🏆
                  </button>

                </div>
              )}

              {/* =================================================
                  SCORE MODAL
              ================================================= */}

              {activeModal === "score" && (
                <div className="text-center">

                  <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#E0FFFA] text-2xl font-black text-[#7AACEB] shadow-inner">
                    {Math.round(safeScore)}
                  </div>

                  <h2 className="mt-5 text-2xl font-black text-[#374151]">
                    Spending Score
                  </h2>

                  <p className="mt-2 text-sm text-[#6B7280]">
                    {getScoreMessage()}
                  </p>

                  <div className="mt-6">

                    <div className="h-4 overflow-hidden rounded-full bg-[#E5E7EB]">

                      <motion.div
                        initial={{
                          width: 0,
                        }}
                        animate={{
                          width: `${Math.min(
                            safeScore,
                            100
                          )}%`,
                        }}
                        transition={{
                          duration: 1,
                        }}
                        className="h-full rounded-full bg-gradient-to-r from-[#7AACEB] to-[#6FCF97]"
                      />

                    </div>

                    <div className="mt-2 flex justify-between text-xs font-bold text-[#9CA3AF]">
                      <span>Needs work</span>
                      <span>Excellent</span>
                    </div>

                  </div>

                  <div className="mt-6 space-y-3 text-left">

                    <div className="flex items-center gap-3 rounded-2xl bg-[#F8FAFC] p-4">

                      <FaMoneyBillWave className="text-[#EF99B4]" />

                      <div>
                        <p className="text-sm font-black text-[#374151]">
                          Track expenses
                        </p>

                        <p className="text-xs text-[#9CA3AF]">
                          Know where your money goes.
                        </p>
                      </div>

                    </div>

                    <div className="flex items-center gap-3 rounded-2xl bg-[#F8FAFC] p-4">

                      <FaPiggyBank className="text-[#7AACEB]" />

                      <div>
                        <p className="text-sm font-black text-[#374151]">
                          Save consistently
                        </p>

                        <p className="text-xs text-[#9CA3AF]">
                          Build your savings over time.
                        </p>
                      </div>

                    </div>

                    <div className="flex items-center gap-3 rounded-2xl bg-[#F8FAFC] p-4">

                      <FaBullseye className="text-[#F2C94C]" />

                      <div>
                        <p className="text-sm font-black text-[#374151]">
                          Set goals
                        </p>

                        <p className="text-xs text-[#9CA3AF]">
                          Give your money a purpose.
                        </p>
                      </div>

                    </div>

                  </div>

                  <button
                    onClick={closeModal}
                    className="mt-6 w-full rounded-2xl bg-[#7AACEB] px-5 py-3 text-sm font-black text-white"
                  >
                    Got it 👍
                  </button>

                </div>
              )}

            </motion.div>
          </motion.div>
        )}

      </AnimatePresence>

      {/* =====================================================
          RESET CONFIRMATION MODAL
      ===================================================== */}

      <AnimatePresence>

        {showResetConfirm && (
          <motion.div
            initial={{
              opacity: 0,
            }}
            animate={{
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
          >

            <motion.div
              initial={{
                opacity: 0,
                scale: 0.9,
              }}
              animate={{
                opacity: 1,
                scale: 1,
              }}
              exit={{
                opacity: 0,
                scale: 0.9,
              }}
              className="w-full max-w-md rounded-[2rem] bg-white p-7 shadow-2xl"
            >

              <div className="text-center">

                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FEF2F2] text-2xl text-[#EB5757]">
                  <FaTrash />
                </div>

                <h2 className="mt-5 text-2xl font-black text-[#374151]">
                  Reset financial data?
                </h2>

                <p className="mt-3 text-sm leading-6 text-[#6B7280]">
                  This will remove your expenses, savings,
                  budget, goals and financial progress for
                  this account.
                </p>

                <p className="mt-3 text-xs font-bold text-[#EB5757]">
                  This action cannot be undone.
                </p>

              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">

                <button
                  onClick={() =>
                    setShowResetConfirm(false)
                  }
                  className="rounded-2xl bg-[#F3F4F6] px-4 py-3 text-sm font-black text-[#6B7280]"
                >
                  Cancel
                </button>

                <button
                  onClick={handleResetData}
                  className="rounded-2xl bg-[#EB5757] px-4 py-3 text-sm font-black text-white"
                >
                  Yes, Reset
                </button>

              </div>

            </motion.div>
          </motion.div>
        )}

      </AnimatePresence>

    </div>
  );
};

export default Profile;