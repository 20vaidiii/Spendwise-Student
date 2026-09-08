import { useMemo } from "react";
import { motion } from "framer-motion";

import {
  FaChartLine,
  FaChartPie,
  FaWallet,
  FaPiggyBank,
  FaArrowUp,
  FaArrowDown,
  FaLightbulb,
  FaTrophy,
  FaMoneyBillWave,
} from "react-icons/fa";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";

import { useExpenses } from "../../context/ExpenseContext";

const Reports = () => {
  const {
    expenses,
    monthlyIncome,
    totalExpenses,
    currentSavings,
    savingsPercentage,
    spendingScore,
    highestSpendingCategory,
  } = useExpenses();

  /* ==========================================
     MONTHLY SPENDING DATA
  ========================================== */

  const monthlySpending = useMemo(() => {
    const now = new Date();

    const months = [];

    for (let i = 5; i >= 0; i--) {
      const date = new Date(
        now.getFullYear(),
        now.getMonth() - i,
        1
      );

      months.push({
        month: date.toLocaleDateString("en-IN", {
          month: "short",
        }),
        monthNumber: date.getMonth(),
        year: date.getFullYear(),
        amount: 0,
      });
    }

    expenses.forEach((expense) => {
      const expenseDate = new Date(
        `${expense.date}T00:00:00`
      );

      const month = expenseDate.getMonth();
      const year = expenseDate.getFullYear();

      const matchingMonth = months.find(
        (item) =>
          item.monthNumber === month &&
          item.year === year
      );

      if (matchingMonth) {
        matchingMonth.amount += Number(
          expense.amount || 0
        );
      }
    });

    return months;
  }, [expenses]);

  /* ==========================================
     CATEGORY DATA
  ========================================== */

  const categoryData = useMemo(() => {
    const categories = {};

    expenses.forEach((expense) => {
      const category =
        expense.category || "Other";

      categories[category] =
        (categories[category] || 0) +
        Number(expense.amount || 0);
    });

    return Object.entries(categories)
      .map(([name, amount]) => ({
        name,
        amount,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [expenses]);

  /* ==========================================
     PIE CHART DATA
  ========================================== */

  const pieData = useMemo(() => {
    return categoryData.slice(0, 6);
  }, [categoryData]);

  /* ==========================================
     SAVINGS DATA
  ========================================== */

  const savingsRate =
    Number(monthlyIncome) > 0
      ? Math.max(
          ((Number(monthlyIncome) -
            Number(totalExpenses)) /
            Number(monthlyIncome)) *
            100,
          0
        )
      : 0;

  const expenseRate =
    Number(monthlyIncome) > 0
      ? Math.min(
          (Number(totalExpenses) /
            Number(monthlyIncome)) *
            100,
          100
        )
      : 0;

  /* ==========================================
     REPORT INSIGHT
  ========================================== */

  const reportInsight = useMemo(() => {
    if (!monthlyIncome) {
      return "Set your monthly income to unlock more detailed financial insights.";
    }

    if (expenseRate > 80) {
      return "Your spending is taking up a large part of your income. Try reducing non-essential expenses.";
    }

    if (expenseRate > 60) {
      return "Your spending is moderate. Keep an eye on your highest spending categories.";
    }

    if (savingsRate >= 30) {
      return "Excellent! You are maintaining a strong savings rate.";
    }

    if (savingsRate >= 20) {
      return "Good progress! A little more consistency could help you reach your goals faster.";
    }

    return "Try creating a small weekly saving target to gradually improve your savings.";
  }, [monthlyIncome, expenseRate, savingsRate]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 py-6">

      {/* ==========================================
          HERO
      ========================================== */}

      <motion.section
        initial={{
          opacity: 0,
          y: 25,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#7AACEB] via-[#C6EBFD] to-[#E0FFFA] p-6 shadow-xl sm:p-8"
      >
        <div className="absolute -right-16 -top-16 h-52 w-52 rounded-full bg-white/30 blur-3xl" />

        <div className="absolute -bottom-20 left-1/3 h-52 w-52 rounded-full bg-[#EF99B4]/20 blur-3xl" />

        <div className="relative z-10">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/70 px-4 py-2 text-xs font-bold text-[#374151]">
            <FaChartLine className="text-[#7AACEB]" />
            Financial Reports
          </div>

          <h1 className="text-3xl font-black tracking-tight text-[#374151] sm:text-4xl">
            Understand your money better. 📊
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#6B7280] sm:text-base">
            Explore your spending patterns, category breakdown,
            monthly expenses, and savings performance in one place.
          </p>
        </div>
      </motion.section>

      {/* ==========================================
          SUMMARY CARDS
      ========================================== */}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">

        <ReportCard
          title="Monthly Income"
          value={`₹${Number(
            monthlyIncome || 0
          ).toLocaleString("en-IN")}`}
          icon={<FaWallet />}
          iconClass="bg-[#C6EBFD] text-[#7AACEB]"
        />

        <ReportCard
          title="Total Expenses"
          value={`₹${Number(
            totalExpenses || 0
          ).toLocaleString("en-IN")}`}
          icon={<FaMoneyBillWave />}
          iconClass="bg-[#FCE2DA] text-[#EF99B4]"
        />

        <ReportCard
          title="Current Savings"
          value={`₹${Number(
            currentSavings || 0
          ).toLocaleString("en-IN")}`}
          icon={<FaPiggyBank />}
          iconClass="bg-[#E0FFFA] text-[#6FCF97]"
        />

        <ReportCard
          title="Spending Score"
          value={`${Number(
            spendingScore || 0
          )}/100`}
          icon={<FaTrophy />}
          iconClass="bg-[#FFF7D6] text-[#F2C94C]"
        />

      </section>

      {/* ==========================================
          MONTHLY SPENDING
      ========================================== */}

      <motion.section
        initial={{
          opacity: 0,
          y: 20,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        className="rounded-3xl border border-white/70 bg-white/80 p-5 shadow-lg backdrop-blur-xl sm:p-6"
      >
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-black text-[#374151]">
              Monthly Spending
            </h2>

            <p className="mt-1 text-xs text-[#9CA3AF]">
              Your spending trend over the last six months.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-[#E0FFFA] px-3 py-2 text-xs font-bold text-[#374151]">
            <FaChartLine className="text-[#7AACEB]" />
            Spending Trend
          </div>
        </div>

        {expenses.length === 0 ? (
          <EmptyChart message="Add expenses to see your monthly spending trend." />
        ) : (
          <div className="h-[320px] w-full">
            <ResponsiveContainer
              width="100%"
              height="100%"
            >
              <AreaChart data={monthlySpending}>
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
                      stopOpacity={0.55}
                    />

                    <stop
                      offset="100%"
                      stopColor="#7AACEB"
                      stopOpacity={0.05}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#E5E7EB"
                />

                <XAxis
                  dataKey="month"
                  tick={{
                    fontSize: 12,
                    fill: "#6B7280",
                  }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  tick={{
                    fontSize: 11,
                    fill: "#6B7280",
                  }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value) =>
                    `₹${value}`
                  }
                />

                <Tooltip
                  formatter={(value) => [
                    `₹${Number(
                      value
                    ).toLocaleString("en-IN")}`,
                    "Expenses",
                  ]}
                  contentStyle={{
                    borderRadius: "16px",
                    border: "none",
                    boxShadow:
                      "0 10px 30px rgba(0,0,0,0.08)",
                  }}
                />

                <Area
                  type="monotone"
                  dataKey="amount"
                  stroke="#7AACEB"
                  strokeWidth={3}
                  fill="url(#spendingGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </motion.section>

      {/* ==========================================
          CATEGORY + SAVINGS
      ========================================== */}

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">

        {/* CATEGORY PIE */}

        <motion.section
          initial={{
            opacity: 0,
            x: -20,
          }}
          animate={{
            opacity: 1,
            x: 0,
          }}
          className="rounded-3xl border border-white/70 bg-white/80 p-5 shadow-lg backdrop-blur-xl sm:p-6"
        >
          <div className="mb-4">
            <h2 className="text-xl font-black text-[#374151]">
              Category Analysis
            </h2>

            <p className="mt-1 text-xs text-[#9CA3AF]">
              See where most of your money is going.
            </p>
          </div>

          {categoryData.length === 0 ? (
            <EmptyChart message="Add expenses to see your category analysis." />
          ) : (
            <>
              <div className="h-[270px]">
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="amount"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={95}
                      paddingAngle={3}
                    >
                      {pieData.map(
                        (_, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={
                              [
                                "#7AACEB",
                                "#EF99B4",
                                "#6FCF97",
                                "#F2C94C",
                                "#C6EBFD",
                                "#FCE2DA",
                              ][index % 6]
                            }
                          />
                        )
                      )}
                    </Pie>

                    <Tooltip
                      formatter={(value) =>
                        `₹${Number(
                          value
                        ).toLocaleString("en-IN")}`
                      }
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2">
                {pieData.map(
                  (category, index) => (
                    <div
                      key={category.name}
                      className="flex items-center justify-between rounded-xl bg-[#F8FAFC] px-3 py-2"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{
                            backgroundColor:
                              [
                                "#7AACEB",
                                "#EF99B4",
                                "#6FCF97",
                                "#F2C94C",
                                "#C6EBFD",
                                "#FCE2DA",
                              ][index % 6],
                          }}
                        />

                        <span className="text-xs font-semibold text-[#6B7280]">
                          {category.name}
                        </span>
                      </div>

                      <span className="text-xs font-black text-[#374151]">
                        ₹
                        {Number(
                          category.amount
                        ).toLocaleString("en-IN")}
                      </span>
                    </div>
                  )
                )}
              </div>
            </>
          )}
        </motion.section>

        {/* SAVINGS ANALYSIS */}

        <motion.section
          initial={{
            opacity: 0,
            x: 20,
          }}
          animate={{
            opacity: 1,
            x: 0,
          }}
          className="rounded-3xl border border-white/70 bg-white/80 p-5 shadow-lg backdrop-blur-xl sm:p-6"
        >
          <div className="mb-6">
            <h2 className="text-xl font-black text-[#374151]">
              Savings Analysis
            </h2>

            <p className="mt-1 text-xs text-[#9CA3AF]">
              Understand how effectively you are saving.
            </p>
          </div>

          <div className="flex flex-col items-center">

            <div className="relative flex h-52 w-52 items-center justify-center">
              <svg
                className="h-52 w-52 -rotate-90"
                viewBox="0 0 120 120"
              >
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  fill="none"
                  stroke="#F1F5F9"
                  strokeWidth="10"
                />

                <motion.circle
                  cx="60"
                  cy="60"
                  r="50"
                  fill="none"
                  stroke="#6FCF97"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray="314"
                  initial={{
                    strokeDashoffset: 314,
                  }}
                  animate={{
                    strokeDashoffset:
                      314 -
                      (Math.min(
                        Number(
                          savingsPercentage ||
                            savingsRate ||
                            0
                        ),
                        100
                      ) /
                        100) *
                        314,
                  }}
                  transition={{
                    duration: 1.2,
                  }}
                />
              </svg>

              <div className="absolute text-center">
                <p className="text-3xl font-black text-[#374151]">
                  {Math.round(
                    Number(
                      savingsPercentage ||
                        savingsRate ||
                        0
                    )
                  )}
                  %
                </p>

                <p className="text-xs font-semibold text-[#9CA3AF]">
                  Savings Rate
                </p>
              </div>
            </div>

            <div className="mt-5 grid w-full grid-cols-2 gap-3">

              <div className="rounded-2xl bg-[#E0FFFA] p-4">
                <div className="flex items-center gap-2">
                  <FaArrowUp className="text-[#6FCF97]" />

                  <span className="text-xs font-bold text-[#6B7280]">
                    Saved
                  </span>
                </div>

                <p className="mt-2 text-lg font-black text-[#374151]">
                  ₹
                  {Number(
                    currentSavings || 0
                  ).toLocaleString("en-IN")}
                </p>
              </div>

              <div className="rounded-2xl bg-[#FCE2DA] p-4">
                <div className="flex items-center gap-2">
                  <FaArrowDown className="text-[#EF99B4]" />

                  <span className="text-xs font-bold text-[#6B7280]">
                    Spent
                  </span>
                </div>

                <p className="mt-2 text-lg font-black text-[#374151]">
                  ₹
                  {Number(
                    totalExpenses || 0
                  ).toLocaleString("en-IN")}
                </p>
              </div>

            </div>
          </div>
        </motion.section>

      </section>

      {/* ==========================================
          CATEGORY BAR CHART
      ========================================== */}

      {categoryData.length > 0 && (
        <motion.section
          initial={{
            opacity: 0,
            y: 20,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          className="rounded-3xl border border-white/70 bg-white/80 p-5 shadow-lg backdrop-blur-xl sm:p-6"
        >
          <div className="mb-6">
            <h2 className="text-xl font-black text-[#374151]">
              Spending by Category
            </h2>

            <p className="mt-1 text-xs text-[#9CA3AF]">
              Compare your expenses across different categories.
            </p>
          </div>

          <div className="h-[330px] w-full">
            <ResponsiveContainer
              width="100%"
              height="100%"
            >
              <BarChart
                data={categoryData}
                margin={{
                  top: 10,
                  right: 10,
                  left: 0,
                  bottom: 10,
                }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#E5E7EB"
                />

                <XAxis
                  dataKey="name"
                  tick={{
                    fontSize: 11,
                    fill: "#6B7280",
                  }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  tick={{
                    fontSize: 11,
                    fill: "#6B7280",
                  }}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip
                  formatter={(value) => [
                    `₹${Number(
                      value
                    ).toLocaleString("en-IN")}`,
                    "Spent",
                  ]}
                  contentStyle={{
                    borderRadius: "16px",
                    border: "none",
                    boxShadow:
                      "0 10px 30px rgba(0,0,0,0.08)",
                  }}
                />

                <Bar
                  dataKey="amount"
                  fill="#7AACEB"
                  radius={[
                    10,
                    10,
                    0,
                    0,
                  ]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.section>
      )}

      {/* ==========================================
          FINANCIAL HEALTH
      ========================================== */}

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">

        <motion.section
          initial={{
            opacity: 0,
            y: 20,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          className="rounded-3xl border border-white/70 bg-white/80 p-6 shadow-lg backdrop-blur-xl"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FCE2DA] text-[#EF99B4]">
              <FaChartPie />
            </div>

            <div>
              <h2 className="font-black text-[#374151]">
                Financial Health
              </h2>

              <p className="text-xs text-[#9CA3AF]">
                Your current money balance
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-5">

            <HealthBar
              label="Income Used"
              value={expenseRate}
              text={`${Math.round(
                expenseRate
              )}%`}
            />

            <HealthBar
              label="Savings Rate"
              value={savingsRate}
              text={`${Math.round(
                savingsRate
              )}%`}
            />

            <HealthBar
              label="Spending Score"
              value={Number(
                spendingScore || 0
              )}
              text={`${Number(
                spendingScore || 0
              )}/100`}
            />

          </div>
        </motion.section>

        {/* TOP CATEGORY */}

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
            delay: 0.1,
          }}
          className="rounded-3xl border border-white/70 bg-gradient-to-br from-[#FCE2DA] to-[#E0FFFA] p-6 shadow-lg"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/70 text-[#EF99B4]">
              <FaTrophy />
            </div>

            <div>
              <h2 className="font-black text-[#374151]">
                Highest Spending Category
              </h2>

              <p className="text-xs text-[#9CA3AF]">
                Where most of your money goes
              </p>
            </div>
          </div>

          <div className="mt-8">

            <p className="text-3xl font-black text-[#374151]">
              {highestSpendingCategory?.category ||
                "No data"}
            </p>

            <p className="mt-2 text-lg font-bold text-[#EF99B4]">
              ₹
              {Number(
                highestSpendingCategory?.amount ||
                  0
              ).toLocaleString("en-IN")}
            </p>

            <p className="mt-4 text-sm leading-6 text-[#6B7280]">
              This is currently your highest spending
              category. Reviewing this category regularly
              can help you identify areas where you may
              be able to save.
            </p>

          </div>
        </motion.section>

      </section>

      {/* ==========================================
          SMART INSIGHT
      ========================================== */}

      <motion.section
        initial={{
          opacity: 0,
          y: 15,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        className="rounded-3xl border border-white/70 bg-gradient-to-r from-[#E0FFFA] to-[#C6EBFD] p-6 shadow-lg"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">

          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/80 text-xl text-[#7AACEB] shadow-sm">
            <FaLightbulb />
          </div>

          <div>
            <h3 className="font-black text-[#374151]">
              Smart Financial Insight
            </h3>

            <p className="mt-1 text-sm leading-6 text-[#6B7280]">
              {reportInsight}
            </p>
          </div>

        </div>
      </motion.section>

    </div>
  );
};


/* ==========================================
   REPORT CARD
========================================== */

const ReportCard = ({
  title,
  value,
  icon,
  iconClass,
}) => {
  return (
    <motion.div
      whileHover={{
        y: -4,
      }}
      className="rounded-3xl border border-white/70 bg-white/75 p-5 shadow-lg backdrop-blur-xl"
    >
      <div className="flex items-center justify-between">

        <div>
          <p className="text-xs font-semibold text-[#9CA3AF]">
            {title}
          </p>

          <h2 className="mt-2 text-2xl font-black text-[#374151]">
            {value}
          </h2>
        </div>

        <div
          className={`flex h-12 w-12 items-center justify-center rounded-2xl ${iconClass}`}
        >
          {icon}
        </div>

      </div>
    </motion.div>
  );
};


/* ==========================================
   HEALTH BAR
========================================== */

const HealthBar = ({
  label,
  value,
  text,
}) => {
  const safeValue = Math.min(
    Math.max(Number(value || 0), 0),
    100
  );

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-bold text-[#6B7280]">
          {label}
        </span>

        <span className="text-xs font-black text-[#374151]">
          {text}
        </span>
      </div>

      <div className="h-3 overflow-hidden rounded-full bg-[#F1F5F9]">
        <motion.div
          initial={{
            width: 0,
          }}
          animate={{
            width: `${safeValue}%`,
          }}
          transition={{
            duration: 0.8,
          }}
          className="h-full rounded-full bg-gradient-to-r from-[#7AACEB] to-[#EF99B4]"
        />
      </div>
    </div>
  );
};


/* ==========================================
   EMPTY CHART
========================================== */

const EmptyChart = ({
  message,
}) => {
  return (
    <div className="flex h-[270px] items-center justify-center text-center">
      <div>
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F8FAFC] text-xl text-[#7AACEB]">
          <FaChartLine />
        </div>

        <p className="mt-4 text-sm font-semibold text-[#6B7280]">
          {message}
        </p>
      </div>
    </div>
  );
};

export default Reports;