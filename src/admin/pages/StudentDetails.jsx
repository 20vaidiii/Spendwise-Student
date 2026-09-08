import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate, useParams } from "react-router-dom";

import {
  FaArrowLeft,
  FaUserGraduate,
  FaEnvelope,
  FaCalendarAlt,
  FaMoneyBillWave,
  FaWallet,
  FaPiggyBank,
  FaBullseye,
  FaCoins,
  FaFire,
  FaTrophy,
  FaReceipt,
  FaChartPie,
  FaCheckCircle,
  FaClock,
} from "react-icons/fa";

/* =====================================================
   STORAGE KEYS
===================================================== */

const USERS_KEY = "spendwise_users";

const getUserDataKey = (userId) =>
  `spendwise_data_${userId}`;

const getGoalsKey = (userId) =>
  `spendwise_goals_${userId}`;

/* =====================================================
   SAFE JSON
===================================================== */

const safeParse = (value, fallback) => {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};

/* =====================================================
   DEFAULT DATA
===================================================== */

const defaultFinancialData = {
  monthlyIncome: 0,
  expenses: [],
  budget: 0,
  savingsGoal: 0,
  coins: 0,
  completedChallenges: [],
  streak: 0,
  badges: [],
  lastActivityDate: null,
};

/* =====================================================
   COMPONENT
===================================================== */

const StudentDetails = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const [student, setStudent] = useState(null);
  const [financialData, setFinancialData] = useState(
    defaultFinancialData
  );
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);

  /* =====================================================
     LOAD STUDENT
  ===================================================== */

  const loadStudent = () => {
    try {
      setLoading(true);

      const users = safeParse(
        localStorage.getItem(USERS_KEY),
        []
      );

      if (!Array.isArray(users)) {
        setStudent(null);
        return;
      }

      const foundStudent = users.find(
        (user) => String(user.id) === String(id)
      );

      if (!foundStudent) {
        setStudent(null);
        return;
      }

      const savedFinancialData = safeParse(
        localStorage.getItem(
          getUserDataKey(foundStudent.id)
        ),
        {}
      );

      const savedGoals = safeParse(
        localStorage.getItem(
          getGoalsKey(foundStudent.id)
        ),
        []
      );

      setStudent(foundStudent);

      setFinancialData({
        ...defaultFinancialData,
        ...savedFinancialData,
        expenses: Array.isArray(
          savedFinancialData.expenses
        )
          ? savedFinancialData.expenses
          : [],
        badges: Array.isArray(
          savedFinancialData.badges
        )
          ? savedFinancialData.badges
          : [],
        completedChallenges: Array.isArray(
          savedFinancialData.completedChallenges
        )
          ? savedFinancialData.completedChallenges
          : [],
      });

      setGoals(
        Array.isArray(savedGoals)
          ? savedGoals
          : []
      );
    } catch (error) {
      console.error(
        "Failed to load student details:",
        error
      );

      setStudent(null);
    } finally {
      setLoading(false);
    }
  };

  /* =====================================================
     INITIAL LOAD
  ===================================================== */

  useEffect(() => {
    loadStudent();

    const refreshStudent = () => {
      loadStudent();
    };

    window.addEventListener(
      "spendwise-data-updated",
      refreshStudent
    );

    window.addEventListener(
      "spendwise-goals-updated",
      refreshStudent
    );

    window.addEventListener(
      "storage",
      refreshStudent
    );

    return () => {
      window.removeEventListener(
        "spendwise-data-updated",
        refreshStudent
      );

      window.removeEventListener(
        "spendwise-goals-updated",
        refreshStudent
      );

      window.removeEventListener(
        "storage",
        refreshStudent
      );
    };
  }, [id]);

  /* =====================================================
     FINANCIAL CALCULATIONS
  ===================================================== */

  const analytics = useMemo(() => {
    const income =
      Number(
        financialData.monthlyIncome
      ) || 0;

    const budget =
      Number(
        financialData.budget
      ) || 0;

    const savingsGoal =
      Number(
        financialData.savingsGoal
      ) || 0;

    const expenses =
      Array.isArray(
        financialData.expenses
      )
        ? financialData.expenses
        : [];

    const totalExpenses =
      expenses.reduce(
        (total, expense) =>
          total +
          (Number(expense.amount) || 0),
        0
      );

    const currentSavings = Math.max(
      income - totalExpenses,
      0
    );

    const remainingBudget =
      Math.max(
        budget - totalExpenses,
        0
      );

    const budgetPercentage =
      budget > 0
        ? Math.min(
            (totalExpenses / budget) *
              100,
            100
          )
        : 0;

    const savingsPercentage =
      savingsGoal > 0
        ? Math.min(
            (currentSavings /
              savingsGoal) *
              100,
            100
          )
        : 0;

    const completedGoals =
      goals.filter(
        (goal) =>
          Number(goal.savedAmount) >=
          Number(goal.targetAmount)
      ).length;

    return {
      income,
      budget,
      savingsGoal,
      expenses,
      totalExpenses,
      currentSavings,
      remainingBudget,
      budgetPercentage,
      savingsPercentage,
      completedGoals,
    };
  }, [financialData, goals]);

  /* =====================================================
     CATEGORY DATA
  ===================================================== */

  const categoryData = useMemo(() => {
    const categories = {};

    analytics.expenses.forEach(
      (expense) => {
        const category =
          expense.category ||
          "Other";

        const amount =
          Number(expense.amount) || 0;

        categories[category] =
          (categories[category] || 0) +
          amount;
      }
    );

    return Object.entries(categories)
      .map(
        ([category, amount]) => ({
          category,
          amount,
        })
      )
      .sort(
        (a, b) =>
          b.amount - a.amount
      );
  }, [analytics.expenses]);

  /* =====================================================
     FORMATTERS
  ===================================================== */

  const formatCurrency = (amount) =>
    `₹${Number(
      amount || 0
    ).toLocaleString("en-IN")}`;

  const formatDate = (date) => {
    if (!date) return "No date";

    const parsedDate =
      new Date(date);

    if (
      Number.isNaN(
        parsedDate.getTime()
      )
    ) {
      return String(date);
    }

    return parsedDate.toLocaleDateString(
      "en-IN",
      {
        day: "numeric",
        month: "short",
        year: "numeric",
      }
    );
  };

  /* =====================================================
     LOADING
  ===================================================== */

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <motion.div
          animate={{
            rotate: 360,
          }}
          transition={{
            repeat: Infinity,
            duration: 1,
            ease: "linear",
          }}
          className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7AACEB] to-[#EF99B4] text-xl text-white shadow-lg"
        >
          <FaChartPie />
        </motion.div>
      </div>
    );
  }

  /* =====================================================
     STUDENT NOT FOUND
  ===================================================== */

  if (!student) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="w-full max-w-md rounded-3xl border border-[#C6EBFD] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FCE2DA] text-2xl text-[#EF99B4]">
            <FaUserGraduate />
          </div>

          <h2 className="mt-5 text-xl font-black text-gray-800">
            Student Not Found
          </h2>

          <p className="mt-2 text-sm text-gray-400">
            This student account may have
            been deleted or no longer exists.
          </p>

          <button
            onClick={() =>
              navigate("/admin/students")
            }
            className="mt-6 rounded-2xl bg-[#7AACEB] px-5 py-3 text-sm font-black text-white transition hover:scale-[1.02]"
          >
            Back to Students
          </button>
        </div>
      </div>
    );
  }

  /* =====================================================
     MAIN UI
  ===================================================== */

  return (
    <div className="mx-auto max-w-[1500px] space-y-6">

      {/* =================================================
          BACK BUTTON
      ================================================= */}

      <button
        onClick={() =>
          navigate("/admin/students")
        }
        className="flex items-center gap-2 rounded-2xl border border-[#C6EBFD] bg-white px-4 py-3 text-sm font-bold text-gray-600 shadow-sm transition hover:-translate-x-1 hover:text-[#7AACEB]"
      >
        <FaArrowLeft />
        Back to Students
      </button>

      {/* =================================================
          PROFILE HEADER
      ================================================= */}

      <motion.section
        initial={{
          opacity: 0,
          y: 20,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-[#7AACEB] via-[#A9C9F2] to-[#EF99B4] p-6 text-white shadow-xl sm:p-8"
      >
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10" />

        <div className="absolute -bottom-28 left-1/2 h-60 w-60 rounded-full bg-white/10" />

        <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">

          <div className="flex items-center gap-4">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[1.5rem] bg-white/20 text-3xl font-black backdrop-blur-md">
              {student.name
                ?.charAt(0)
                ?.toUpperCase() || "S"}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-black sm:text-3xl">
                  {student.name ||
                    "Student"}
                </h1>

                <span className="rounded-full bg-white/20 px-3 py-1 text-[10px] font-black backdrop-blur-md">
                  STUDENT
                </span>
              </div>

              <div className="mt-2 flex flex-wrap gap-3 text-xs text-white/80">
                <span className="flex items-center gap-1.5">
                  <FaEnvelope />
                  {student.email}
                </span>

                <span className="flex items-center gap-1.5">
                  <FaCalendarAlt />
                  Joined{" "}
                  {formatDate(
                    student.createdAt ||
                      student.created_at
                  )}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white/20 px-5 py-4 backdrop-blur-md">
            <p className="text-[9px] font-black uppercase tracking-widest text-white/70">
              Student ID
            </p>

            <p className="mt-1 break-all text-xs font-black">
              {student.id}
            </p>
          </div>

        </div>
      </motion.section>

      {/* =================================================
          FINANCIAL STAT CARDS
      ================================================= */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {/* INCOME */}

        <StatCard
          title="Monthly Income"
          value={formatCurrency(
            analytics.income
          )}
          icon={<FaMoneyBillWave />}
          iconBg="bg-[#E0FFFA]"
          iconColor="text-[#7AACEB]"
        />

        {/* EXPENSE */}

        <StatCard
          title="Total Expenses"
          value={formatCurrency(
            analytics.totalExpenses
          )}
          icon={<FaWallet />}
          iconBg="bg-[#FCE2DA]"
          iconColor="text-[#EF99B4]"
        />

        {/* SAVINGS */}

        <StatCard
          title="Current Savings"
          value={formatCurrency(
            analytics.currentSavings
          )}
          icon={<FaPiggyBank />}
          iconBg="bg-[#E0FFFA]"
          iconColor="text-[#7AACEB]"
        />

        {/* COINS */}

        <StatCard
          title="SpendWise Coins"
          value={financialData.coins || 0}
          icon={<FaCoins />}
          iconBg="bg-[#FFF8DD]"
          iconColor="text-[#D4A72C]"
        />

      </div>

      {/* =================================================
          FINANCIAL HEALTH
      ================================================= */}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

        {/* BUDGET */}

        <motion.section
          initial={{
            opacity: 0,
            y: 15,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          className="rounded-3xl border border-[#C6EBFD] bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-[#EF99B4]">
                Budget
              </p>

              <h2 className="mt-1 text-xl font-black text-gray-800">
                Budget Health
              </h2>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FCE2DA] text-[#EF99B4]">
              <FaWallet />
            </div>
          </div>

          <div className="mt-6">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-3xl font-black text-gray-800">
                  {Math.round(
                    analytics.budgetPercentage
                  )}
                  %
                </p>

                <p className="mt-1 text-xs font-bold text-gray-400">
                  Budget used
                </p>
              </div>

              <div className="text-right">
                <p className="text-sm font-black text-gray-700">
                  {formatCurrency(
                    analytics.totalExpenses
                  )}
                </p>

                <p className="text-xs text-gray-400">
                  of{" "}
                  {formatCurrency(
                    analytics.budget
                  )}
                </p>
              </div>
            </div>

            <div className="mt-5 h-4 overflow-hidden rounded-full bg-[#F1F5F8]">
              <motion.div
                initial={{
                  width: 0,
                }}
                animate={{
                  width: `${analytics.budgetPercentage}%`,
                }}
                transition={{
                  duration: 1,
                }}
                className="h-full rounded-full bg-gradient-to-r from-[#7AACEB] to-[#EF99B4]"
              />
            </div>

            <div className="mt-4 flex items-center justify-between">
              <span className="text-xs font-bold text-gray-400">
                Remaining
              </span>

              <span className="text-sm font-black text-[#7AACEB]">
                {formatCurrency(
                  analytics.remainingBudget
                )}
              </span>
            </div>
          </div>
        </motion.section>

        {/* SAVINGS */}

        <motion.section
          initial={{
            opacity: 0,
            y: 15,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            delay: 0.1,
          }}
          className="rounded-3xl border border-[#C6EBFD] bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-[#7AACEB]">
                Savings
              </p>

              <h2 className="mt-1 text-xl font-black text-gray-800">
                Savings Progress
              </h2>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E0FFFA] text-[#7AACEB]">
              <FaPiggyBank />
            </div>
          </div>

          <div className="mt-6">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-3xl font-black text-gray-800">
                  {Math.round(
                    analytics.savingsPercentage
                  )}
                  %
                </p>

                <p className="mt-1 text-xs font-bold text-gray-400">
                  Goal progress
                </p>
              </div>

              <div className="text-right">
                <p className="text-sm font-black text-gray-700">
                  {formatCurrency(
                    analytics.currentSavings
                  )}
                </p>

                <p className="text-xs text-gray-400">
                  of{" "}
                  {formatCurrency(
                    analytics.savingsGoal
                  )}
                </p>
              </div>
            </div>

            <div className="mt-5 h-4 overflow-hidden rounded-full bg-[#F1F5F8]">
              <motion.div
                initial={{
                  width: 0,
                }}
                animate={{
                  width: `${analytics.savingsPercentage}%`,
                }}
                transition={{
                  duration: 1,
                  delay: 0.1,
                }}
                className="h-full rounded-full bg-gradient-to-r from-[#8ED8CC] to-[#7AACEB]"
              />
            </div>

            <div className="mt-4 flex items-center justify-between">
              <span className="text-xs font-bold text-gray-400">
                Target
              </span>

              <span className="text-sm font-black text-[#7AACEB]">
                {formatCurrency(
                  analytics.savingsGoal
                )}
              </span>
            </div>
          </div>
        </motion.section>

      </div>

      {/* =================================================
          GAMIFICATION
      ================================================= */}

      <section className="rounded-3xl border border-[#C6EBFD] bg-white p-6 shadow-sm">

        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-[#EF99B4]">
              Gamification
            </p>

            <h2 className="mt-1 text-xl font-black text-gray-800">
              Student Achievements
            </h2>
          </div>

          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF8DD] text-[#D4A72C]">
            <FaTrophy />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">

          <MiniStat
            icon={<FaCoins />}
            value={
              financialData.coins || 0
            }
            label="Coins"
            className="text-[#D4A72C]"
          />

          <MiniStat
            icon={<FaFire />}
            value={
              financialData.streak || 0
            }
            label="Day Streak"
            className="text-[#EF99B4]"
          />

          <MiniStat
            icon={<FaTrophy />}
            value={
              financialData.badges
                ?.length || 0
            }
            label="Badges"
            className="text-[#9B7FD4]"
          />

          <MiniStat
            icon={<FaCheckCircle />}
            value={
              financialData
                .completedChallenges
                ?.length || 0
            }
            label="Challenges"
            className="text-[#7AACEB]"
          />

        </div>

        {/* BADGES */}

        <div className="mt-6">

          <p className="mb-3 text-xs font-black text-gray-600">
            Earned Badges
          </p>

          {financialData.badges?.length ===
          0 ? (
            <div className="rounded-2xl bg-[#F8FBFF] p-5 text-center">
              <FaTrophy className="mx-auto text-xl text-gray-300" />

              <p className="mt-2 text-xs font-bold text-gray-400">
                No badges earned yet.
              </p>
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              {financialData.badges.map(
                (badge, index) => (
                  <div
                    key={`${badge}-${index}`}
                    className="flex items-center gap-2 rounded-2xl bg-[#FFF8DD] px-4 py-3"
                  >
                    <FaTrophy className="text-[#D4A72C]" />

                    <span className="text-xs font-black text-gray-700">
                      {badge}
                    </span>
                  </div>
                )
              )}
            </div>
          )}

        </div>
      </section>

      {/* =================================================
          GOALS
      ================================================= */}

      <section className="rounded-3xl border border-[#C6EBFD] bg-white p-6 shadow-sm">

        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-[#7AACEB]">
              Financial Goals
            </p>

            <h2 className="mt-1 text-xl font-black text-gray-800">
              Savings Goals
            </h2>
          </div>

          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F3EEFF] text-[#9B7FD4]">
            <FaBullseye />
          </div>
        </div>

        {goals.length === 0 ? (
          <div className="mt-6 rounded-2xl bg-[#F8FBFF] p-8 text-center">
            <FaBullseye className="mx-auto text-2xl text-gray-300" />

            <p className="mt-3 text-sm font-bold text-gray-400">
              This student has not created
              any goals yet.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2">

            {goals.map((goal) => {
              const target =
                Number(
                  goal.targetAmount
                ) || 0;

              const saved =
                Number(
                  goal.savedAmount
                ) || 0;

              const progress =
                target > 0
                  ? Math.min(
                      (saved / target) *
                        100,
                      100
                    )
                  : 0;

              const completed =
                saved >= target &&
                target > 0;

              return (
                <div
                  key={goal.id}
                  className="rounded-2xl border border-[#EEF5F8] bg-[#F8FBFF] p-5"
                >

                  <div className="flex items-start justify-between gap-3">

                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3EEFF] text-[#9B7FD4]">
                        <FaBullseye />
                      </div>

                      <div>
                        <h3 className="text-sm font-black text-gray-700">
                          {goal.name ||
                            "Savings Goal"}
                        </h3>

                        <p className="mt-1 text-[10px] text-gray-400">
                          Target:{" "}
                          {formatCurrency(
                            target
                          )}
                        </p>
                      </div>
                    </div>

                    {completed ? (
                      <span className="flex items-center gap-1 rounded-full bg-[#E0FFFA] px-2.5 py-1 text-[9px] font-black text-[#4BA99A]">
                        <FaCheckCircle />
                        Completed
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 rounded-full bg-[#FFF8DD] px-2.5 py-1 text-[9px] font-black text-[#B58A1C]">
                        <FaClock />
                        In progress
                      </span>
                    )}

                  </div>

                  <div className="mt-5 flex items-center justify-between text-xs">
                    <span className="font-bold text-gray-400">
                      Saved
                    </span>

                    <span className="font-black text-gray-700">
                      {formatCurrency(
                        saved
                      )}
                    </span>
                  </div>

                  <div className="mt-2 h-3 overflow-hidden rounded-full bg-white">
                    <motion.div
                      initial={{
                        width: 0,
                      }}
                      animate={{
                        width: `${progress}%`,
                      }}
                      transition={{
                        duration: 0.8,
                      }}
                      className="h-full rounded-full bg-gradient-to-r from-[#7AACEB] to-[#9B7FD4]"
                    />
                  </div>

                  <div className="mt-2 text-right text-[10px] font-black text-[#7AACEB]">
                    {Math.round(
                      progress
                    )}
                    %
                  </div>

                  {goal.targetDate && (
                    <p className="mt-3 flex items-center gap-1.5 text-[10px] font-bold text-gray-400">
                      <FaCalendarAlt />
                      Target date:{" "}
                      {formatDate(
                        goal.targetDate
                      )}
                    </p>
                  )}

                </div>
              );
            })}

          </div>
        )}

      </section>

      {/* =================================================
          EXPENSE CATEGORY ANALYSIS
      ================================================= */}

      <section className="rounded-3xl border border-[#C6EBFD] bg-white p-6 shadow-sm">

        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-[#EF99B4]">
              Spending Analysis
            </p>

            <h2 className="mt-1 text-xl font-black text-gray-800">
              Expense Categories
            </h2>
          </div>

          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FCE2DA] text-[#EF99B4]">
            <FaChartPie />
          </div>
        </div>

        {categoryData.length === 0 ? (
          <div className="mt-6 rounded-2xl bg-[#F8FBFF] p-8 text-center">
            <FaReceipt className="mx-auto text-2xl text-gray-300" />

            <p className="mt-3 text-sm font-bold text-gray-400">
              No expenses recorded yet.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-5">

            {categoryData.map(
              (item, index) => {
                const max =
                  categoryData[0]
                    ?.amount || 1;

                const percentage =
                  (item.amount / max) *
                  100;

                return (
                  <div key={item.category}>
                    <div className="mb-2 flex items-center justify-between">

                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E0FFFA] text-[10px] font-black text-[#7AACEB]">
                          {index + 1}
                        </span>

                        <span className="text-sm font-bold text-gray-600">
                          {item.category}
                        </span>
                      </div>

                      <span className="text-sm font-black text-gray-700">
                        {formatCurrency(
                          item.amount
                        )}
                      </span>

                    </div>

                    <div className="h-3 overflow-hidden rounded-full bg-[#F1F5F8]">
                      <motion.div
                        initial={{
                          width: 0,
                        }}
                        animate={{
                          width: `${percentage}%`,
                        }}
                        transition={{
                          duration: 0.8,
                          delay:
                            index * 0.05,
                        }}
                        className="h-full rounded-full bg-gradient-to-r from-[#7AACEB] to-[#EF99B4]"
                      />
                    </div>
                  </div>
                );
              }
            )}

          </div>
        )}

      </section>

      {/* =================================================
          EXPENSE HISTORY
      ================================================= */}

      <section className="rounded-3xl border border-[#C6EBFD] bg-white p-6 shadow-sm">

        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-[#7AACEB]">
              Transaction History
            </p>

            <h2 className="mt-1 text-xl font-black text-gray-800">
              Recent Expenses
            </h2>
          </div>

          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E0FFFA] text-[#7AACEB]">
            <FaReceipt />
          </div>
        </div>

        {analytics.expenses.length ===
        0 ? (
          <div className="mt-6 rounded-2xl bg-[#F8FBFF] p-8 text-center">
            <FaReceipt className="mx-auto text-2xl text-gray-300" />

            <p className="mt-3 text-sm font-bold text-gray-400">
              No expense records found.
            </p>
          </div>
        ) : (
          <div className="mt-6 overflow-x-auto">

            <table className="w-full min-w-[650px]">
              <thead>
                <tr className="border-b border-[#EEF5F8] text-left">
                  <th className="pb-4 text-[10px] font-black uppercase tracking-wider text-gray-400">
                    Category
                  </th>

                  <th className="pb-4 text-[10px] font-black uppercase tracking-wider text-gray-400">
                    Description
                  </th>

                  <th className="pb-4 text-[10px] font-black uppercase tracking-wider text-gray-400">
                    Date
                  </th>

                  <th className="pb-4 text-right text-[10px] font-black uppercase tracking-wider text-gray-400">
                    Amount
                  </th>
                </tr>
              </thead>

              <tbody>
                {[...analytics.expenses]
                  .reverse()
                  .slice(0, 10)
                  .map(
                    (
                      expense,
                      index
                    ) => (
                      <tr
                        key={
                          expense.id ||
                          index
                        }
                        className="border-b border-[#F2F6F8] last:border-0"
                      >
                        <td className="py-4">
                          <span className="rounded-xl bg-[#E0FFFA] px-3 py-2 text-[10px] font-black text-[#7AACEB]">
                            {expense.category ||
                              "Other"}
                          </span>
                        </td>

                        <td className="py-4 text-xs font-bold text-gray-600">
                          {expense.description ||
                            expense.title ||
                            "Expense"}
                        </td>

                        <td className="py-4 text-xs text-gray-400">
                          {formatDate(
                            expense.date ||
                              expense.createdAt
                          )}
                        </td>

                        <td className="py-4 text-right text-sm font-black text-[#EF99B4]">
                          {formatCurrency(
                            expense.amount
                          )}
                        </td>
                      </tr>
                    )
                  )}
              </tbody>
            </table>

          </div>
        )}

      </section>

      {/* =================================================
          ACCOUNT INFORMATION
      ================================================= */}

      <section className="rounded-3xl border border-[#C6EBFD] bg-gradient-to-r from-[#F8FBFF] via-white to-[#FFF9FC] p-6 shadow-sm">

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E0FFFA] text-[#7AACEB]">
            <FaUserGraduate />
          </div>

          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-[#7AACEB]">
              Account Information
            </p>

            <h2 className="mt-1 text-lg font-black text-gray-800">
              Student Account
            </h2>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">

          <InfoItem
            label="Name"
            value={
              student.name ||
              "Not available"
            }
          />

          <InfoItem
            label="Email"
            value={
              student.email ||
              "Not available"
            }
          />

          <InfoItem
            label="Student ID"
            value={
              student.id ||
              "Not available"
            }
          />

          <InfoItem
            label="Joined"
            value={formatDate(
              student.createdAt ||
                student.created_at
            )}
          />

        </div>
      </section>

    </div>
  );
};

/* =====================================================
   STAT CARD
===================================================== */

const StatCard = ({
  title,
  value,
  icon,
  iconBg,
  iconColor,
}) => {
  return (
    <motion.div
      whileHover={{
        y: -5,
      }}
      className="rounded-3xl border border-[#C6EBFD] bg-white p-5 shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">

        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">
            {title}
          </p>

          <h2 className="mt-2 truncate text-2xl font-black text-gray-800">
            {value}
          </h2>
        </div>

        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${iconBg} ${iconColor}`}
        >
          {icon}
        </div>

      </div>
    </motion.div>
  );
};

/* =====================================================
   MINI STAT
===================================================== */

const MiniStat = ({
  icon,
  value,
  label,
  className,
}) => {
  return (
    <div className="rounded-2xl bg-[#F8FBFF] p-4 text-center">
      <div
        className={`mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-white ${className}`}
      >
        {icon}
      </div>

      <p className="mt-3 text-lg font-black text-gray-700">
        {value}
      </p>

      <p className="mt-1 text-[9px] font-black uppercase tracking-wider text-gray-400">
        {label}
      </p>
    </div>
  );
};

/* =====================================================
   INFO ITEM
===================================================== */

const InfoItem = ({
  label,
  value,
}) => {
  return (
    <div className="rounded-2xl bg-white p-4">
      <p className="text-[9px] font-black uppercase tracking-wider text-gray-400">
        {label}
      </p>

      <p className="mt-2 break-words text-sm font-black text-gray-700">
        {value}
      </p>
    </div>
  );
};

export default StudentDetails;