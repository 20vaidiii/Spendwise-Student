import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";

import {
  FaWallet,
  FaReceipt,
  FaPiggyBank,
  FaChartLine,
  FaBullseye,
  FaCoins,
  FaFire,
  FaArrowUp,
  FaArrowDown,
  FaLightbulb,
  FaCheckCircle,
  FaPlus,
} from "react-icons/fa";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

import { useAuth } from "../../context/AuthContext";
import { useExpenses } from "../../context/ExpenseContext";

const Dashboard = () => {
  const { user } = useAuth();

  const {
    expenses = [],
    monthlyIncome = 0,
    totalExpenses = 0,
    currentSavings = 0,
    remainingBudget = 0,
    budgetPercentage = 0,
    savingsPercentage = 0,
    savingsGoal = 0,
    spendingScore = 0,
    highestSpendingCategory = null,
    coins = 0,
    streak = 0,
  } = useExpenses();

  /* =====================================================
     GOALS
  ===================================================== */

  const [goals, setGoals] = useState([]);

  const loadGoals = () => {
    if (!user?.id) {
      setGoals([]);
      return;
    }

    try {
      const storageKey = `spendwise_goals_${user.id}`;
      const savedGoals = localStorage.getItem(storageKey);

      if (!savedGoals) {
        setGoals([]);
        return;
      }

      const parsedGoals = JSON.parse(savedGoals);

      setGoals(
        Array.isArray(parsedGoals)
          ? parsedGoals
          : []
      );
    } catch (error) {
      console.error(
        "Failed to load dashboard goals:",
        error
      );

      setGoals([]);
    }
  };

  /* =====================================================
     LOAD GOALS WHEN USER CHANGES
  ===================================================== */

  useEffect(() => {
    loadGoals();
  }, [user?.id]);

  /* =====================================================
     LISTEN FOR GOAL UPDATES
  ===================================================== */

  useEffect(() => {
    const handleGoalUpdate = () => {
      loadGoals();
    };

    window.addEventListener(
      "storage",
      handleGoalUpdate
    );

    window.addEventListener(
      "spendwise-goals-updated",
      handleGoalUpdate
    );

    return () => {
      window.removeEventListener(
        "storage",
        handleGoalUpdate
      );

      window.removeEventListener(
        "spendwise-goals-updated",
        handleGoalUpdate
      );
    };
  }, [user?.id]);

  /* =====================================================
     CURRENCY FORMATTER
  ===================================================== */

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number(amount) || 0);
  };

  /* =====================================================
     CURRENT MONTH
  ===================================================== */

  const currentMonthName =
    new Date().toLocaleDateString("en-IN", {
      month: "long",
    });

  /* =====================================================
     SPENDING OVERVIEW
  ===================================================== */

  const spendingOverviewData = useMemo(() => {
    const months = [];

    const now = new Date();

    for (let i = 5; i >= 0; i--) {
      const date = new Date(
        now.getFullYear(),
        now.getMonth() - i,
        1
      );

      months.push({
        year: date.getFullYear(),
        month: date.getMonth(),

        label: date.toLocaleDateString("en-IN", {
          month: "short",
        }),

        fullLabel: date.toLocaleDateString("en-IN", {
          month: "long",
          year: "numeric",
        }),

        amount: 0,
      });
    }

    expenses.forEach((expense) => {
      if (!expense?.date) {
        return;
      }

      const expenseDate = new Date(expense.date);

      if (Number.isNaN(expenseDate.getTime())) {
        return;
      }

      const matchingMonth = months.find(
        (month) =>
          month.year ===
            expenseDate.getFullYear() &&
          month.month === expenseDate.getMonth()
      );

      if (matchingMonth) {
        matchingMonth.amount +=
          Number(expense.amount) || 0;
      }
    });

    return months;
  }, [expenses]);

  /* =====================================================
     CURRENT / PREVIOUS MONTH SPENDING
  ===================================================== */

  const currentMonthSpending =
    spendingOverviewData[
      spendingOverviewData.length - 1
    ]?.amount || 0;

  const previousMonthSpending =
    spendingOverviewData[
      spendingOverviewData.length - 2
    ]?.amount || 0;

  const spendingDifference =
    currentMonthSpending -
    previousMonthSpending;

  const spendingIncreased =
    spendingDifference > 0;

  /* =====================================================
     SAFE PERCENTAGES
  ===================================================== */

  const safeBudgetPercentage = Math.min(
    Math.max(
      Number(budgetPercentage) || 0,
      0
    ),
    100
  );

  const safeSavingsPercentage = Math.min(
    Math.max(
      Number(savingsPercentage) || 0,
      0
    ),
    100
  );

  const safeSpendingScore = Math.min(
    Math.max(
      Number(spendingScore) || 0,
      0
    ),
    100
  );

  /* =====================================================
     TOP SPENDING CATEGORY
  ===================================================== */

  const topCategoryName =
    typeof highestSpendingCategory ===
      "object" &&
    highestSpendingCategory !== null
      ? highestSpendingCategory.category
      : highestSpendingCategory;

  const topCategoryAmount =
    typeof highestSpendingCategory ===
      "object" &&
    highestSpendingCategory !== null
      ? Number(
          highestSpendingCategory.amount
        ) || 0
      : 0;

  /* =====================================================
     GOAL STATISTICS
  ===================================================== */

  const goalStats = useMemo(() => {
    if (!Array.isArray(goals) || goals.length === 0) {
      return {
        totalGoals: 0,
        completedGoals: 0,
        totalTarget: 0,
        totalSaved: 0,
        progress: 0,
      };
    }

    const totalTarget = goals.reduce(
      (total, goal) =>
        total +
        (Number(goal.targetAmount) || 0),
      0
    );

    const totalSaved = goals.reduce(
      (total, goal) =>
        total +
        (Number(goal.savedAmount) || 0),
      0
    );

    const completedGoals = goals.filter(
      (goal) =>
        Number(goal.savedAmount) >=
        Number(goal.targetAmount) &&
        Number(goal.targetAmount) > 0
    ).length;

    const progress =
      totalTarget > 0
        ? Math.min(
            (totalSaved / totalTarget) * 100,
            100
          )
        : 0;

    return {
      totalGoals: goals.length,
      completedGoals,
      totalTarget,
      totalSaved,
      progress,
    };
  }, [goals]);

  /* =====================================================
     DISPLAY GOALS
     
     Show maximum 3 goals on Dashboard.
  ===================================================== */

  const displayedGoals = useMemo(() => {
    return [...goals]
      .sort((a, b) => {
        const aCompleted =
          Number(a.savedAmount) >=
          Number(a.targetAmount);

        const bCompleted =
          Number(b.savedAmount) >=
          Number(b.targetAmount);

        if (aCompleted !== bCompleted) {
          return aCompleted ? 1 : -1;
        }

        return (
          new Date(b.createdAt || 0) -
          new Date(a.createdAt || 0)
        );
      })
      .slice(0, 3);
  }, [goals]);

  /* =====================================================
     SMART INSIGHT
  ===================================================== */

  const getSmartInsight = () => {
    if (
      !monthlyIncome ||
      monthlyIncome <= 0
    ) {
      return "Add your monthly income to start getting personalized financial insights.";
    }

    if (totalExpenses === 0) {
      return "You haven't recorded any expenses yet. Start tracking your spending to understand your habits.";
    }

    if (safeBudgetPercentage >= 90) {
      return "You're very close to your budget limit. Try reducing unnecessary spending for the rest of the month.";
    }

    if (safeBudgetPercentage >= 70) {
      return "You've used most of your budget. Keep an eye on your daily spending.";
    }

    if (safeSavingsPercentage >= 80) {
      return "Amazing! You're doing a great job building your savings this month.";
    }

    if (spendingIncreased) {
      return "Your spending is higher than last month. Review your recent expenses and see where you can save.";
    }

    if (goalStats.totalGoals > 0) {
      return "You're making progress toward your financial goals. Keep tracking your spending and stay consistent!";
    }

    return "Your spending habits look healthy. Keep tracking your expenses and stay consistent.";
  };

  /* =====================================================
     QUICK STATS
  ===================================================== */

  const quickStats = [
    {
      title: "Monthly Income",
      value: formatCurrency(monthlyIncome),
      icon: FaWallet,
      iconBg: "bg-[#C6EBFD]",
      iconColor: "text-[#4F8FD8]",
      badge: "Income",
    },

    {
      title: "Total Expenses",
      value: formatCurrency(totalExpenses),
      icon: FaReceipt,
      iconBg: "bg-[#FCE2DA]",
      iconColor: "text-[#EF99B4]",
      badge: `${expenses.length} records`,
    },

    {
      title: "Current Savings",
      value: formatCurrency(currentSavings),
      icon: FaPiggyBank,
      iconBg: "bg-[#E0FFFA]",
      iconColor: "text-[#4CAF91]",
      badge: `${Math.round(
        safeSavingsPercentage
      )}%`,
    },

    {
      title: "Remaining Budget",
      value: formatCurrency(remainingBudget),
      icon: FaChartLine,
      iconBg: "bg-[#EDE9FE]",
      iconColor: "text-[#8B7ED8]",
      badge: `${Math.round(
        safeBudgetPercentage
      )}% used`,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl py-6">

      {/* =================================================
          HERO
      ================================================= */}

      <motion.section
        initial={{
          opacity: 0,
          y: 25,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        transition={{
          duration: 0.6,
        }}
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

          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/65">
                Your Financial Dashboard ✨
              </p>

              <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Hey,{" "}
                {user?.name?.split(" ")[0] ||
                  "there"}! 👋
              </h1>

              <p className="mt-2 max-w-xl text-sm leading-6 text-white/75">
                Here's your financial snapshot
                for {currentMonthName}. Keep
                tracking, keep saving and stay
                in control.
              </p>
            </div>

            <motion.div
              whileHover={{
                scale: 1.05,
                rotate: 2,
              }}
              className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[26px] border border-white/20 bg-white/15 text-4xl shadow-lg backdrop-blur-md"
            >
              💰
            </motion.div>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">

            <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md">
              <p className="text-[10px] uppercase tracking-wider text-white/60">
                Income
              </p>

              <p className="mt-1 text-lg font-extrabold">
                {formatCurrency(monthlyIncome)}
              </p>
            </div>

            <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md">
              <p className="text-[10px] uppercase tracking-wider text-white/60">
                Spent
              </p>

              <p className="mt-1 text-lg font-extrabold">
                {formatCurrency(totalExpenses)}
              </p>
            </div>

            <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md">
              <p className="text-[10px] uppercase tracking-wider text-white/60">
                Savings
              </p>

              <p className="mt-1 text-lg font-extrabold">
                {formatCurrency(currentSavings)}
              </p>
            </div>

            <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md">
              <p className="text-[10px] uppercase tracking-wider text-white/60">
                Score
              </p>

              <p className="mt-1 text-lg font-extrabold">
                {Math.round(
                  safeSpendingScore
                )}
                /100
              </p>
            </div>

          </div>
        </div>
      </motion.section>

      {/* =================================================
          STAT CARDS
      ================================================= */}

      <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">

        {quickStats.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <motion.div
              key={stat.title}
              initial={{
                opacity: 0,
                y: 20,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              transition={{
                delay: 0.1 + index * 0.08,
              }}
              whileHover={{
                y: -5,
              }}
              className="rounded-[26px] border border-white/80 bg-white/70 p-5 shadow-lg backdrop-blur-xl"
            >
              <div className="flex items-center justify-between">

                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl ${stat.iconBg} ${stat.iconColor}`}
                >
                  <Icon />
                </div>

                <span className="rounded-full bg-white px-2 py-1 text-[9px] font-bold text-[#9CA3AF] shadow-sm">
                  {stat.badge}
                </span>
              </div>

              <p className="mt-5 text-xs font-medium text-[#9CA3AF]">
                {stat.title}
              </p>

              <p className="mt-1 text-2xl font-extrabold text-[#374151]">
                {stat.value}
              </p>
            </motion.div>
          );
        })}

      </section>

      {/* =================================================
          MAIN CONTENT
      ================================================= */}

      <section className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1.7fr_1fr]">

        {/* =================================================
            SPENDING OVERVIEW
        ================================================= */}

        <motion.div
          initial={{
            opacity: 0,
            y: 20,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            delay: 0.35,
          }}
          className="rounded-[28px] border border-white/80 bg-white/70 p-5 shadow-lg backdrop-blur-xl sm:p-6"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

            <div className="flex items-center gap-2">

              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E0FFFA] text-[#4CAF91]">
                <FaChartLine />
              </div>

              <div>
                <h2 className="text-lg font-extrabold text-[#374151]">
                  Spending Overview
                </h2>

                <p className="text-[10px] text-[#9CA3AF]">
                  Your actual spending over
                  the last 6 months
                </p>
              </div>

            </div>

            {spendingDifference !== 0 && (
              <div
                className={`flex w-fit items-center gap-1 rounded-full px-3 py-1.5 text-[10px] font-bold ${
                  spendingIncreased
                    ? "bg-[#FCE2DA] text-[#D96F8D]"
                    : "bg-[#E0FFFA] text-[#4CAF91]"
                }`}
              >
                {spendingIncreased ? (
                  <FaArrowUp />
                ) : (
                  <FaArrowDown />
                )}

                {formatCurrency(
                  Math.abs(
                    spendingDifference
                  )
                )}
              </div>
            )}

          </div>

          <div className="mt-6 h-[280px] w-full">

            <ResponsiveContainer
              width="100%"
              height="100%"
            >
              <AreaChart
                data={spendingOverviewData}
                margin={{
                  top: 10,
                  right: 5,
                  left: -20,
                  bottom: 0,
                }}
              >

                <defs>
                  <linearGradient
                    id="spendingGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor="#7AACEB"
                      stopOpacity={0.35}
                    />

                    <stop
                      offset="100%"
                      stopColor="#7AACEB"
                      stopOpacity={0.03}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="4 4"
                  stroke="#E5E7EB"
                  vertical={false}
                />

                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{
                    fill: "#9CA3AF",
                    fontSize: 11,
                  }}
                />

                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{
                    fill: "#9CA3AF",
                    fontSize: 10,
                  }}
                  tickFormatter={(value) =>
                    value >= 1000
                      ? `₹${Math.round(
                          value / 1000
                        )}k`
                      : `₹${value}`
                  }
                />

                <Tooltip
                  cursor={{
                    stroke: "#C6EBFD",
                    strokeWidth: 2,
                  }}
                  contentStyle={{
                    borderRadius: "16px",
                    border: "1px solid #E5E7EB",
                    backgroundColor:
                      "rgba(255,255,255,0.95)",
                    boxShadow:
                      "0 10px 30px rgba(0,0,0,0.08)",
                  }}
                  labelStyle={{
                    color: "#374151",
                    fontWeight: 700,
                    fontSize: 12,
                  }}
                  formatter={(value) => [
                    formatCurrency(value),
                    "Spent",
                  ]}
                  labelFormatter={(
                    label,
                    payload
                  ) => {
                    const item =
                      payload?.[0]?.payload;

                    return (
                      item?.fullLabel ||
                      label
                    );
                  }}
                />

                <Area
                  type="monotone"
                  dataKey="amount"
                  stroke="#7AACEB"
                  strokeWidth={3}
                  fill="url(#spendingGradient)"
                  activeDot={{
                    r: 6,
                    strokeWidth: 3,
                    stroke: "#FFFFFF",
                  }}
                />

              </AreaChart>
            </ResponsiveContainer>

          </div>

          <div className="mt-4 flex items-center justify-between border-t border-[#E5E7EB]/70 pt-4">

            <div>
              <p className="text-[10px] text-[#9CA3AF]">
                This month
              </p>

              <p className="mt-1 text-sm font-extrabold text-[#374151]">
                {formatCurrency(
                  currentMonthSpending
                )}
              </p>
            </div>

            <div className="text-right">
              <p className="text-[10px] text-[#9CA3AF]">
                Previous month
              </p>

              <p className="mt-1 text-sm font-extrabold text-[#374151]">
                {formatCurrency(
                  previousMonthSpending
                )}
              </p>
            </div>

          </div>
        </motion.div>

        {/* =================================================
            FINANCIAL HEALTH
        ================================================= */}

        <motion.div
          initial={{
            opacity: 0,
            y: 20,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            delay: 0.45,
          }}
          className="rounded-[28px] border border-white/80 bg-white/70 p-5 shadow-lg backdrop-blur-xl sm:p-6"
        >

          <div className="flex items-center gap-3">

            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EDE9FE] text-[#8B7ED8]">
              <FaChartLine />
            </div>

            <div>
              <h2 className="text-lg font-extrabold text-[#374151]">
                Financial Health
              </h2>

              <p className="text-[10px] text-[#9CA3AF]">
                Your monthly progress
              </p>
            </div>

          </div>

          {/* Budget */}

          <div className="mt-7">

            <div className="flex items-center justify-between">

              <div>
                <p className="text-xs font-bold text-[#374151]">
                  Budget Usage
                </p>

                <p className="mt-1 text-[10px] text-[#9CA3AF]">
                  {Math.round(
                    safeBudgetPercentage
                  )}
                  % used
                </p>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#C6EBFD] text-sm font-extrabold text-[#4F8FD8]">
                {Math.round(
                  safeBudgetPercentage
                )}
                %
              </div>

            </div>

            <div className="mt-3 h-3 overflow-hidden rounded-full bg-[#F1F5F9]">

              <motion.div
                initial={{
                  width: 0,
                }}
                animate={{
                  width: `${safeBudgetPercentage}%`,
                }}
                transition={{
                  duration: 1.2,
                  ease: "easeOut",
                }}
                className={`h-full rounded-full ${
                  safeBudgetPercentage >= 90
                    ? "bg-gradient-to-r from-[#EB5757] to-[#EF99B4]"
                    : safeBudgetPercentage >= 70
                    ? "bg-gradient-to-r from-[#F2C94C] to-[#EF99B4]"
                    : "bg-gradient-to-r from-[#7AACEB] to-[#9D8FE8]"
                }`}
              />

            </div>

          </div>

          {/* Savings */}

          <div className="mt-7">

            <div className="flex items-center justify-between">

              <div>
                <p className="text-xs font-bold text-[#374151]">
                  Savings Goal
                </p>

                <p className="mt-1 text-[10px] text-[#9CA3AF]">
                  Goal:{" "}
                  {formatCurrency(
                    savingsGoal
                  )}
                </p>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E0FFFA] text-sm font-extrabold text-[#4CAF91]">
                {Math.round(
                  safeSavingsPercentage
                )}
                %
              </div>

            </div>

            <div className="mt-3 h-3 overflow-hidden rounded-full bg-[#F1F5F9]">

              <motion.div
                initial={{
                  width: 0,
                }}
                animate={{
                  width: `${safeSavingsPercentage}%`,
                }}
                transition={{
                  duration: 1.2,
                  delay: 0.2,
                  ease: "easeOut",
                }}
                className="h-full rounded-full bg-gradient-to-r from-[#6FCF97] to-[#7AACEB]"
              />

            </div>

          </div>

          {/* Spending Score */}

          <div className="mt-7 rounded-2xl bg-gradient-to-r from-[#FCE2DA] via-[#E0FFFA] to-[#C6EBFD] p-4">

            <div className="flex items-center justify-between">

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#7AACEB]">
                  Spending Score
                </p>

                <p className="mt-1 text-2xl font-extrabold text-[#374151]">
                  {Math.round(
                    safeSpendingScore
                  )}

                  <span className="text-sm text-[#9CA3AF]">
                    /100
                  </span>
                </p>
              </div>

              <div className="text-3xl">
                {safeSpendingScore >= 80
                  ? "🌟"
                  : safeSpendingScore >= 60
                  ? "✨"
                  : "💪"}
              </div>

            </div>

          </div>

        </motion.div>

      </section>

      {/* =================================================
          GOALS PROGRESS
      ================================================= */}

      <motion.section
        initial={{
          opacity: 0,
          y: 25,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        transition={{
          delay: 0.5,
        }}
        className="mt-6 rounded-[28px] border border-white/80 bg-white/70 p-5 shadow-lg backdrop-blur-xl sm:p-6"
      >

        {/* Goals Header */}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

          <div className="flex items-center gap-3">

            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FCE2DA] text-[#EF99B4]">
              <FaBullseye />
            </div>

            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#EF99B4]">
                Financial Goals 🎯
              </p>

              <h2 className="mt-1 text-xl font-extrabold text-[#374151]">
                Goals Progress
              </h2>

              <p className="mt-1 text-xs text-[#9CA3AF]">
                Track the things you're saving
                for.
              </p>
            </div>

          </div>

          {goalStats.totalGoals > 0 && (
            <div className="flex w-fit items-center gap-2 rounded-full bg-[#E0FFFA] px-4 py-2 text-xs font-bold text-[#4CAF91]">

              <FaCheckCircle />

              {goalStats.completedGoals}/
              {goalStats.totalGoals} completed

            </div>
          )}

        </div>

        {/* =================================================
            NO GOALS
        ================================================= */}

        {displayedGoals.length === 0 ? (

          <div className="mt-6 rounded-2xl border border-dashed border-[#C6EBFD] bg-gradient-to-r from-[#F8FCFF] to-[#FFF8FA] p-8 text-center">

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EDE9FE] text-xl text-[#8B7ED8]">
              <FaBullseye />
            </div>

            <h3 className="mt-4 text-base font-extrabold text-[#374151]">
              No financial goals yet
            </h3>

            <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-[#9CA3AF]">
              Create your first savings goal
              and start working toward something
              meaningful.
            </p>

            <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#7AACEB] shadow-sm">
              <FaPlus />
              Create a goal from Goals
            </div>

          </div>

        ) : (

          <>

            {/* Overall Goal Progress */}

            <div className="mt-6 rounded-2xl bg-gradient-to-r from-[#E0FFFA] via-[#C6EBFD] to-[#FCE2DA] p-4">

              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#7AACEB]">
                    Overall Progress
                  </p>

                  <p className="mt-1 text-lg font-extrabold text-[#374151]">
                    {formatCurrency(
                      goalStats.totalSaved
                    )}{" "}
                    <span className="text-xs font-semibold text-[#9CA3AF]">
                      of{" "}
                      {formatCurrency(
                        goalStats.totalTarget
                      )}
                    </span>
                  </p>
                </div>

                <div className="text-left sm:text-right">

                  <p className="text-2xl font-extrabold text-[#4CAF91]">
                    {Math.round(
                      goalStats.progress
                    )}
                    %
                  </p>

                  <p className="text-[10px] text-[#9CA3AF]">
                    goals progress
                  </p>

                </div>

              </div>

              <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/70">

                <motion.div
                  initial={{
                    width: 0,
                  }}
                  animate={{
                    width: `${goalStats.progress}%`,
                  }}
                  transition={{
                    duration: 1.2,
                    ease: "easeOut",
                  }}
                  className="h-full rounded-full bg-gradient-to-r from-[#7AACEB] via-[#8B7ED8] to-[#EF99B4]"
                />

              </div>

            </div>

            {/* Individual Goals */}

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">

              {displayedGoals.map(
                (goal, index) => {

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
                    target > 0 &&
                    saved >= target;

                  return (
                    <motion.div
                      key={goal.id}
                      initial={{
                        opacity: 0,
                        y: 15,
                      }}
                      animate={{
                        opacity: 1,
                        y: 0,
                      }}
                      transition={{
                        delay:
                          0.55 +
                          index * 0.08,
                      }}
                      whileHover={{
                        y: -4,
                      }}
                      className="rounded-2xl border border-[#E5E7EB]/70 bg-white/80 p-4 shadow-sm"
                    >

                      <div className="flex items-start justify-between gap-3">

                        <div className="min-w-0">

                          <p className="truncate text-sm font-extrabold text-[#374151]">
                            {goal.name ||
                              "Unnamed Goal"}
                          </p>

                          {goal.targetDate && (
                            <p className="mt-1 text-[10px] text-[#9CA3AF]">
                              Target:{" "}
                              {new Date(
                                goal.targetDate
                              ).toLocaleDateString(
                                "en-IN",
                                {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                }
                              )}
                            </p>
                          )}

                        </div>

                        {completed ? (

                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E0FFFA] text-[#4CAF91]">
                            <FaCheckCircle />
                          </div>

                        ) : (

                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FCE2DA] text-[#EF99B4]">
                            <FaBullseye />
                          </div>

                        )}

                      </div>

                      <div className="mt-5 flex items-end justify-between">

                        <div>

                          <p className="text-[10px] text-[#9CA3AF]">
                            Saved
                          </p>

                          <p className="mt-1 text-base font-extrabold text-[#374151]">
                            {formatCurrency(
                              saved
                            )}
                          </p>

                        </div>

                        <div className="text-right">

                          <p className="text-[10px] text-[#9CA3AF]">
                            Target
                          </p>

                          <p className="mt-1 text-xs font-bold text-[#7AACEB]">
                            {formatCurrency(
                              target
                            )}
                          </p>

                        </div>

                      </div>

                      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#F1F5F9]">

                        <motion.div
                          initial={{
                            width: 0,
                          }}
                          animate={{
                            width: `${progress}%`,
                          }}
                          transition={{
                            duration: 1,
                            delay:
                              0.3 +
                              index * 0.1,
                            ease: "easeOut",
                          }}
                          className={`h-full rounded-full ${
                            completed
                              ? "bg-gradient-to-r from-[#6FCF97] to-[#4CAF91]"
                              : "bg-gradient-to-r from-[#7AACEB] to-[#EF99B4]"
                          }`}
                        />

                      </div>

                      <div className="mt-2 flex items-center justify-between">

                        <span className="text-[10px] font-bold text-[#9CA3AF]">
                          {Math.round(
                            progress
                          )}
                          %
                        </span>

                        <span
                          className={`text-[10px] font-bold ${
                            completed
                              ? "text-[#4CAF91]"
                              : "text-[#7AACEB]"
                          }`}
                        >
                          {completed
                            ? "Completed 🎉"
                            : `${formatCurrency(
                                Math.max(
                                  target -
                                    saved,
                                  0
                                )
                              )} left`}
                        </span>

                      </div>

                    </motion.div>
                  );
                }
              )}

            </div>

            {goals.length > 3 && (
              <div className="mt-5 text-center">

                <p className="text-xs font-semibold text-[#9CA3AF]">
                  + {goals.length - 3} more{" "}
                  {goals.length - 3 === 1
                    ? "goal"
                    : "goals"}{" "}
                  available on the Goals page.
                </p>

              </div>
            )}

          </>
        )}

      </motion.section>

      {/* =================================================
          LOWER CARDS
      ================================================= */}

      <section className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">

        {/* Top Category */}

        <motion.div
          initial={{
            opacity: 0,
            y: 20,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            delay: 0.6,
          }}
          whileHover={{
            y: -4,
          }}
          className="rounded-[28px] border border-white/80 bg-white/70 p-5 shadow-lg backdrop-blur-xl"
        >

          <div className="flex items-center gap-3">

            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FCE2DA] text-[#EF99B4]">
              <FaReceipt />
            </div>

            <div>

              <p className="text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF]">
                Top Category
              </p>

              <h3 className="mt-1 text-lg font-extrabold text-[#374151]">
                {topCategoryName ||
                  "No data yet"}
              </h3>

              {topCategoryAmount > 0 && (
                <p className="mt-1 text-xs font-semibold text-[#EF99B4]">
                  {formatCurrency(
                    topCategoryAmount
                  )}{" "}
                  spent
                </p>
              )}

            </div>

          </div>

          <p className="mt-5 text-xs leading-5 text-[#6B7280]">
            This is currently your highest
            spending category. Review it
            regularly to keep your expenses
            under control.
          </p>

        </motion.div>

        {/* Tracking Streak */}

        <motion.div
          initial={{
            opacity: 0,
            y: 20,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            delay: 0.68,
          }}
          whileHover={{
            y: -4,
          }}
          className="rounded-[28px] border border-white/80 bg-white/70 p-5 shadow-lg backdrop-blur-xl"
        >

          <div className="flex items-center justify-between">

            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FCE2DA] text-[#EF99B4]">
              <FaFire />
            </div>

            <span className="text-2xl">
              🔥
            </span>

          </div>

          <p className="mt-5 text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF]">
            Tracking Streak
          </p>

          <p className="mt-1 text-2xl font-extrabold text-[#374151]">
            {Number(streak) || 0} days
          </p>

          <p className="mt-2 text-xs text-[#6B7280]">
            Keep tracking your expenses
            consistently.
          </p>

        </motion.div>

        {/* Coins */}

        <motion.div
          initial={{
            opacity: 0,
            y: 20,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            delay: 0.76,
          }}
          whileHover={{
            y: -4,
          }}
          className="rounded-[28px] border border-white/80 bg-white/70 p-5 shadow-lg backdrop-blur-xl"
        >

          <div className="flex items-center justify-between">

            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF8D9] text-[#D8AE22]">
              <FaCoins />
            </div>

            <span className="text-2xl">
              🪙
            </span>

          </div>

          <p className="mt-5 text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF]">
            SpendWise Coins
          </p>

          <p className="mt-1 text-2xl font-extrabold text-[#374151]">
            {Number(coins) || 0}
          </p>

          <p className="mt-2 text-xs text-[#6B7280]">
            Earn coins by completing healthy
            money habits.
          </p>

        </motion.div>

      </section>

      {/* =================================================
          SMART INSIGHT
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
        transition={{
          delay: 0.82,
        }}
        className="mt-6 overflow-hidden rounded-[28px] border border-white/80 bg-gradient-to-r from-[#E0FFFA] via-[#C6EBFD] to-[#FCE2DA] p-6 shadow-lg"
      >

        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">

          <motion.div
            animate={{
              y: [0, -5, 0],
              rotate: [0, 3, -3, 0],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
            }}
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white text-xl text-[#7AACEB] shadow-md"
          >
            <FaLightbulb />
          </motion.div>

          <div className="flex-1">

            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#7AACEB]">
              Smart Money Insight ✨
            </p>

            <h3 className="mt-1 text-base font-extrabold text-[#374151]">
              {getSmartInsight()}
            </h3>

          </div>

          <div className="hidden shrink-0 items-center gap-2 rounded-2xl bg-white/70 px-4 py-3 text-xs font-bold text-[#7AACEB] shadow-sm sm:flex">
            <FaBullseye />
            Stay on track
          </div>

        </div>

      </motion.section>

      {/* =================================================
          MOTIVATION
      ================================================= */}

      <motion.section
        initial={{
          opacity: 0,
          scale: 0.98,
        }}
        animate={{
          opacity: 1,
          scale: 1,
        }}
        transition={{
          delay: 0.9,
        }}
        className="mt-6 rounded-[28px] border border-white/80 bg-white/60 p-5 shadow-lg backdrop-blur-xl sm:p-6"
      >

        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">

          <div>

            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#EF99B4]">
              Your Money Journey 🌱
            </p>

            <h3 className="mt-2 text-lg font-extrabold text-[#374151]">
              Small financial habits create
              big results.
            </h3>

            <p className="mt-1 max-w-2xl text-xs leading-5 text-[#6B7280]">
              Track every expense, stay within
              your budget and keep working toward
              your savings goal. You've got this!
            </p>

          </div>

          <div className="flex items-center gap-3">

            <motion.div
              whileHover={{
                scale: 1.05,
              }}
              className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FCE2DA] text-[#EF99B4]"
            >
              <FaPiggyBank />
            </motion.div>

            <motion.div
              whileHover={{
                scale: 1.05,
              }}
              className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C6EBFD] text-[#7AACEB]"
            >
              <FaWallet />
            </motion.div>

            <motion.div
              whileHover={{
                scale: 1.05,
              }}
              className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E0FFFA] text-[#4CAF91]"
            >
              <FaArrowUp />
            </motion.div>

          </div>

        </div>

      </motion.section>

    </div>
  );
};

export default Dashboard;