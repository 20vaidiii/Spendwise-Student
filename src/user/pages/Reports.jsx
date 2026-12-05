
import React, { useMemo } from "react";
import { motion } from "framer-motion";

import {
  FaChartLine,
  FaChartPie,
  FaWallet,
  FaPiggyBank,
  FaLightbulb,
  FaTrophy,
  FaMoneyBillWave,
  FaFilePdf,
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

const TIME_ZONE = "Asia/Kolkata";

const COLORS = [
  "#7AACEB",
  "#EF99B4",
  "#67C9B7",
  "#F5B97B",
  "#A99AEF",
  "#F28C8C",
  "#82C7E8",
  "#B5D99C",
];

const formatCurrency = (amount) => {
  return `₹${Number(amount || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
};

// Get date parts according to Indian time.
const getIndiaDateParts = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-IN", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  return {
    year: Number(parts.find((part) => part.type === "year").value),
    month: Number(parts.find((part) => part.type === "month").value),
    day: Number(parts.find((part) => part.type === "day").value),
  };
};

// Convert an expense date into YYYY-MM-DD using India time.
const getExpenseDateKey = (date) => {
  if (!date) return null;

  if (
    typeof date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(date)
  ) {
    return date;
  }

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return null;
  }

  const parts = getIndiaDateParts(parsedDate);

  return `${parts.year}-${String(parts.month).padStart(
    2,
    "0"
  )}-${String(parts.day).padStart(2, "0")}`;
};

const getMonthKey = (year, month) => {
  return `${year}-${String(month).padStart(2, "0")}`;
};

const Reports = () => {
  const {
    expenses = [],
    monthlyIncome = 0,
    monthlyExpenses,
    currentSavings,
    spendingScore = 0,
  } = useExpenses();

  const today = new Date();
  const indiaDate = getIndiaDateParts(today);

  const currentYear = indiaDate.year;
  const currentMonth = indiaDate.month;

  const currentMonthKey = getMonthKey(
    currentYear,
    currentMonth
  );

  const income = Number(monthlyIncome) || 0;

  // Current month's expenses.
  const currentMonthExpenses = useMemo(() => {
    return expenses.filter((expense) => {
      const dateKey = getExpenseDateKey(expense.date);

      return dateKey?.slice(0, 7) === currentMonthKey;
    });
  }, [expenses, currentMonthKey]);

  // Calculate the current month's expense total.
  const calculatedMonthTotal = useMemo(() => {
    return currentMonthExpenses.reduce(
      (sum, expense) =>
        sum + Math.max(0, Number(expense.amount) || 0),
      0
    );
  }, [currentMonthExpenses]);

  const currentMonthTotal =
    Number.isFinite(Number(monthlyExpenses))
      ? Number(monthlyExpenses)
      : calculatedMonthTotal;

  // Keep savings consistent with ExpenseContext.
  const calculatedSavings = Math.max(
    income - currentMonthTotal,
    0
  );

  const monthlySavings =
    Number.isFinite(Number(currentSavings))
      ? Number(currentSavings)
      : calculatedSavings;

  const monthlySavingsRate =
    income > 0
      ? (monthlySavings / income) * 100
      : 0;

  const expenseRate =
    income > 0
      ? (currentMonthTotal / income) * 100
      : 0;

  // Last six months spending trend.
  const monthlySpending = useMemo(() => {
    const months = [];

    for (let i = 5; i >= 0; i--) {
      const date = new Date(
        Date.UTC(currentYear, currentMonth - 1 - i, 1)
      );

      const year = date.getUTCFullYear();
      const month = date.getUTCMonth() + 1;
      const monthKey = getMonthKey(year, month);

      const total = expenses.reduce((sum, expense) => {
        const expenseDateKey = getExpenseDateKey(
          expense.date
        );

        if (expenseDateKey?.slice(0, 7) === monthKey) {
          return (
            sum + Math.max(0, Number(expense.amount) || 0)
          );
        }

        return sum;
      }, 0);

      const monthLabel = date.toLocaleString("en-IN", {
        month: "short",
        timeZone: "UTC",
      });

      months.push({
        month:
          year !== currentYear
            ? `${monthLabel} '${String(year).slice(-2)}`
            : monthLabel,
        spending: total,
      });
    }

    return months;
  }, [expenses, currentYear, currentMonth]);

  // Category-wise spending for the current month.
  const categoryData = useMemo(() => {
    const categoryTotals = {};

    currentMonthExpenses.forEach((expense) => {
      const category = expense.category?.trim() || "Other";

      const amount = Math.max(
        0,
        Number(expense.amount) || 0
      );

      categoryTotals[category] =
        (categoryTotals[category] || 0) + amount;
    });

    return Object.entries(categoryTotals)
      .map(([name, value]) => ({
        name,
        value,
      }))
      .sort((a, b) => b.value - a.value);
  }, [currentMonthExpenses]);

  const pieData = categoryData.slice(0, 6);

  const highestCategory =
    categoryData.length > 0
      ? categoryData[0].name
      : "None";

  const highestCategoryAmount =
    categoryData.length > 0
      ? categoryData[0].value
      : 0;

  // Smart financial insight.
  const reportInsight = useMemo(() => {
    if (income <= 0) {
      return "Add your monthly income to start understanding your financial health.";
    }

    if (currentMonthTotal > income) {
      return "Your expenses are higher than your monthly income. Review your spending and try reducing non-essential expenses.";
    }

    if (monthlySavingsRate >= 30) {
      return "Great work! You are saving at least 30% of your monthly income. Keep it up!";
    }

    if (monthlySavingsRate >= 10) {
      return "You are maintaining some savings. Try increasing your savings gradually.";
    }

    return "Your savings are currently low. Review your category-wise expenses and work towards improving your savings.";
  }, [income, currentMonthTotal, monthlySavingsRate]);

  // Generate PDF monthly report - Direct Download.
  const downloadMonthlyReport = async () => {
    try {
      const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
        import("jspdf"),
        import("jspdf-autotable"),
      ]);
      const doc = new jsPDF();

      const monthName = new Date(
        Date.UTC(currentYear, currentMonth - 1, 1)
      ).toLocaleString("en-IN", {
        month: "long",
        timeZone: "UTC",
      });

      const reportDate = new Intl.DateTimeFormat("en-IN", {
        timeZone: TIME_ZONE,
        day: "2-digit",
        month: "long",
        year: "numeric",
      }).format(today);

      // PDF heading.
      doc.setFontSize(22);
      doc.setTextColor(65, 115, 170);
      doc.text("SpendWise Student", 14, 20);

      doc.setFontSize(15);
      doc.setTextColor(50, 50, 50);
      doc.text("Monthly Financial Report", 14, 31);

      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);

      doc.text(
        `Report Period: ${monthName} ${currentYear}`,
        14,
        40
      );

      doc.text(`Generated On: ${reportDate}`, 14, 46);

      // Financial summary.
      autoTable(doc, {
        startY: 55,
        head: [["Financial Summary", "Amount"]],
        body: [
          ["Monthly Income", formatCurrency(income)],
          [
            "Monthly Expenses",
            formatCurrency(currentMonthTotal),
          ],
          [
            "Estimated Savings",
            formatCurrency(monthlySavings),
          ],
          [
            "Savings Rate",
            `${monthlySavingsRate.toFixed(1)}%`,
          ],
          ["Expense Rate", `${expenseRate.toFixed(1)}%`],
        ],
        theme: "grid",
        headStyles: {
          fillColor: [122, 172, 235],
        },
        styles: {
          fontSize: 10,
          cellPadding: 4,
        },
      });

      // Category-wise report.
      const categoryRows = categoryData.map((category) => [
        category.name,
        formatCurrency(category.value),
        currentMonthTotal > 0
          ? `${(
              (category.value / currentMonthTotal) *
              100
            ).toFixed(1)}%`
          : "0%",
      ]);

      let nextY = doc.lastAutoTable.finalY + 12;

      doc.setFontSize(13);
      doc.setTextColor(50, 50, 50);
      doc.text("Category-wise Spending", 14, nextY);

      autoTable(doc, {
        startY: nextY + 5,
        head: [["Category", "Amount Spent", "Percentage"]],
        body:
          categoryRows.length > 0
            ? categoryRows
            : [["No expenses recorded", "-", "-"]],
        theme: "grid",
        headStyles: {
          fillColor: [103, 201, 183],
        },
        styles: {
          fontSize: 9,
          cellPadding: 4,
        },
      });

      // Individual expense details.
      nextY = doc.lastAutoTable.finalY + 12;

      doc.setFontSize(13);
      doc.text("Individual Expense Details", 14, nextY);

      const expenseRows = currentMonthExpenses.map(
        (expense) => [
          getExpenseDateKey(expense.date) || "-",
          expense.title ||
            expense.description ||
            "Expense",
          expense.category || "Other",
          formatCurrency(expense.amount),
        ]
      );

      autoTable(doc, {
        startY: nextY + 5,
        head: [["Date", "Description", "Category", "Amount"]],
        body:
          expenseRows.length > 0
            ? expenseRows
            : [["-", "No expenses recorded", "-", "-"]],
        theme: "grid",
        headStyles: {
          fillColor: [239, 153, 180],
        },
        styles: {
          fontSize: 8,
          cellPadding: 3,
          overflow: "linebreak",
        },
        columnStyles: {
          0: { cellWidth: 30 },
          1: { cellWidth: 65 },
          2: { cellWidth: 45 },
          3: { cellWidth: 35 },
        },
      });

      // Footer on every page.
      const pageCount = doc.internal.getNumberOfPages();

      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);

        const pageHeight = doc.internal.pageSize.height;
        const pageWidth = doc.internal.pageSize.width;

        doc.setFontSize(8);
        doc.setTextColor(130, 130, 130);

        doc.text(
          "Generated by SpendWise Student",
          14,
          pageHeight - 10
        );

        doc.text(
          `Page ${i} of ${pageCount}`,
          pageWidth - 35,
          pageHeight - 10
        );
      }

      // Generate PDF file and directly download it.
      // navigator.share() is intentionally not used because
      // it opens the macOS/iOS Share menu.
      const fileName = `SpendWise_Monthly_Report_${currentYear}_${String(
        currentMonth
      ).padStart(2, "0")}.pdf`;

      doc.save(fileName);
    } catch (error) {
      if (error.name === "AbortError") {
        return;
      }

      console.error("Monthly report PDF error:", error);

      alert(
        "Unable to generate the report. Please try again."
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FBFF] px-4 py-8 md:px-8">

      {/* PAGE HEADER */}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative mb-8 overflow-hidden rounded-3xl bg-gradient-to-r from-[#C6EBFD] via-[#E0FFFA] to-[#FCE2DA] p-7 shadow-sm md:p-10"
      >
        <div className="relative z-10 max-w-2xl">

          <p className="mb-2 text-sm font-bold uppercase tracking-wider text-[#5B8FC9]">
            Your Financial Overview
          </p>

          <h1 className="text-3xl font-extrabold text-gray-800 md:text-4xl">
            Reports & Analytics
          </h1>

          <p className="mt-3 text-sm leading-6 text-gray-600 md:text-base">
            Understand your spending habits, track your savings,
            and make smarter financial decisions.
          </p>

          <motion.button
            whileHover={{ scale: 1.04, y: -2 }}
            whileTap={{ scale: 0.96 }}
            onClick={downloadMonthlyReport}
            className="mt-6 inline-flex items-center gap-3 rounded-xl bg-white px-6 py-3.5 text-sm font-extrabold text-[#5B8FC9] shadow-lg transition hover:bg-[#F8FAFC]"
          >
            <FaFilePdf className="text-lg text-[#EF99B4]" />
            Download Monthly Report
          </motion.button>

        </div>

        <FaChartLine className="absolute -bottom-7 -right-5 text-[180px] text-white/40" />

      </motion.div>

      {/* SUMMARY CARDS */}

      <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

        <ReportCard
          title="Monthly Income"
          value={formatCurrency(income)}
          icon={<FaWallet />}
          color="bg-[#C6EBFD]"
          description="Your monthly income"
        />

        <ReportCard
          title="Monthly Expenses"
          value={formatCurrency(currentMonthTotal)}
          icon={<FaMoneyBillWave />}
          color="bg-[#FCE2DA]"
          description="Spent this month"
        />

        <ReportCard
          title="Estimated Savings"
          value={formatCurrency(monthlySavings)}
          icon={<FaPiggyBank />}
          color="bg-[#E0FFFA]"
          description="Income minus expenses"
        />

        <ReportCard
          title="Savings Rate"
          value={`${monthlySavingsRate.toFixed(1)}%`}
          icon={<FaChartPie />}
          color="bg-[#F9E2EE]"
          description="Percentage of income saved"
        />

      </div>

      {/* SPENDING TREND */}

      <div className="mb-8 grid grid-cols-1 gap-6 xl:grid-cols-3">

        <div className="rounded-3xl bg-white p-6 shadow-sm xl:col-span-2">

          <div className="mb-6">
            <h2 className="text-xl font-extrabold text-gray-800">
              Spending Trend
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Your expenses over the last six months
            </p>
          </div>

          {expenses.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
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
                      offset="5%"
                      stopColor="#7AACEB"
                      stopOpacity={0.4}
                    />

                    <stop
                      offset="95%"
                      stopColor="#7AACEB"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E8EEF5"
                />

                <XAxis dataKey="month" />
                <YAxis />

                <Tooltip
                  formatter={(value) => formatCurrency(value)}
                />

                <Area
                  type="monotone"
                  dataKey="spending"
                  stroke="#7AACEB"
                  strokeWidth={3}
                  fill="url(#spendingGradient)"
                />

              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <EmptyChart />
          )}

        </div>

        {/* CATEGORY PIE CHART */}

        <div className="rounded-3xl bg-white p-6 shadow-sm">

          <h2 className="text-xl font-extrabold text-gray-800">
            Category Spending
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Where your money goes this month
          </p>

          {pieData.length > 0 ? (
            <>

              <ResponsiveContainer width="100%" height={230}>
                <PieChart>

                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                  >
                    {pieData.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>

                  <Tooltip
                    formatter={(value) => formatCurrency(value)}
                  />

                </PieChart>
              </ResponsiveContainer>

              <div className="space-y-3">

                {pieData.map((item, index) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between text-sm"
                  >

                    <div className="flex items-center gap-2">

                      <span
                        className="h-3 w-3 rounded-full"
                        style={{
                          backgroundColor:
                            COLORS[index % COLORS.length],
                        }}
                      />

                      <span className="text-gray-600">
                        {item.name}
                      </span>

                    </div>

                    <span className="font-bold text-gray-800">
                      {formatCurrency(item.value)}
                    </span>

                  </div>
                ))}

              </div>

            </>
          ) : (
            <EmptyChart />
          )}

        </div>

      </div>

      {/* SAVINGS AND EXPENSE HEALTH */}

      <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-2">

        <div className="rounded-3xl bg-white p-6 shadow-sm">

          <h2 className="text-xl font-extrabold text-gray-800">
            Financial Health
          </h2>

          <p className="mb-6 mt-1 text-sm text-gray-500">
            Understand your income utilization
          </p>

          <HealthBar
            title="Savings Rate"
            percentage={Math.max(
              0,
              Math.min(100, monthlySavingsRate)
            )}
            color="#67C9B7"
          />

          <HealthBar
            title="Expense Rate"
            percentage={Math.max(
              0,
              Math.min(100, expenseRate)
            )}
            color="#EF99B4"
          />

          <HealthBar
            title="Spending Score"
            percentage={Math.max(
              0,
              Math.min(100, Number(spendingScore) || 0)
            )}
            color="#7AACEB"
          />

        </div>

        {/* HIGHEST SPENDING CATEGORY */}

        <div className="rounded-3xl bg-gradient-to-br from-[#FCE2DA] to-[#F9E2EE] p-7 shadow-sm">

          <div className="mb-4 flex items-center justify-between">

            <div>

              <p className="text-sm font-bold text-gray-600">
                Highest Spending Category
              </p>

              <h2 className="mt-2 text-2xl font-extrabold text-gray-800">
                {highestCategory}
              </h2>

            </div>

            <div className="rounded-2xl bg-white/70 p-4 text-3xl text-[#EF99B4]">
              <FaTrophy />
            </div>

          </div>

          <p className="text-sm leading-6 text-gray-600">
            This is the category where you spent the most
            money during the current month.
          </p>

          <div className="mt-5 rounded-2xl bg-white/70 p-4">

            <p className="text-xs font-semibold text-gray-500">
              Total spending in this category
            </p>

            <p className="mt-1 text-2xl font-extrabold text-gray-800">
              {formatCurrency(highestCategoryAmount)}
            </p>

          </div>

        </div>

      </div>

      {/* CATEGORY BAR CHART */}

      <div className="mb-8 rounded-3xl bg-white p-6 shadow-sm">

        <h2 className="text-xl font-extrabold text-gray-800">
          Category-wise Analysis
        </h2>

        <p className="mb-6 mt-1 text-sm text-gray-500">
          Compare your spending across different categories
        </p>

        {categoryData.length > 0 ? (
          <ResponsiveContainer width="100%" height={320}>
            <BarChart
              data={categoryData}
              margin={{
                top: 10,
                right: 15,
                left: 10,
                bottom: 10,
              }}
            >

              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#E8EEF5"
              />

              <XAxis
                dataKey="name"
                tick={{ fontSize: 12 }}
                interval={0}
              />

              <YAxis />

              <Tooltip
                formatter={(value) => formatCurrency(value)}
              />

              <Bar
                dataKey="value"
                fill="#7AACEB"
                radius={[8, 8, 0, 0]}
                barSize={38}
              />

            </BarChart>
          </ResponsiveContainer>
        ) : (
          <EmptyChart />
        )}

      </div>

      {/* SMART INSIGHT */}

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl bg-gradient-to-r from-[#E0FFFA] to-[#C6EBFD] p-7 shadow-sm"
      >

        <div className="flex items-start gap-4">

          <div className="rounded-2xl bg-white/80 p-4 text-2xl text-[#5B8FC9]">
            <FaLightbulb />
          </div>

          <div>

            <h2 className="text-xl font-extrabold text-gray-800">
              Smart Financial Insight
            </h2>

            <p className="mt-2 text-sm leading-7 text-gray-600">
              {reportInsight}
            </p>

          </div>

        </div>

      </motion.div>

    </div>
  );
};

// SUMMARY CARD COMPONENT
const ReportCard = ({
  title,
  value,
  icon,
  color,
  description,
}) => {
  return (
    <motion.div
      whileHover={{ y: -5 }}
      className="rounded-3xl bg-white p-6 shadow-sm transition"
    >

      <div className="flex items-center justify-between">

        <div>

          <p className="text-sm font-semibold text-gray-500">
            {title}
          </p>

          <h3 className="mt-2 text-2xl font-extrabold text-gray-800">
            {value}
          </h3>

        </div>

        <div
          className={`${color} rounded-2xl p-4 text-2xl text-gray-700`}
        >
          {icon}
        </div>

      </div>

      <p className="mt-4 text-xs text-gray-400">
        {description}
      </p>

    </motion.div>
  );
};

// FINANCIAL HEALTH BAR COMPONENT
const HealthBar = ({ title, percentage, color }) => {
  return (
    <div className="mb-6">

      <div className="mb-2 flex items-center justify-between">

        <span className="text-sm font-semibold text-gray-600">
          {title}
        </span>

        <span className="text-sm font-bold text-gray-800">
          {percentage.toFixed(1)}%
        </span>

      </div>

      <div className="h-3 overflow-hidden rounded-full bg-gray-100">

        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 1 }}
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
        />

      </div>

    </div>
  );
};

// EMPTY CHART COMPONENT
const EmptyChart = () => {
  return (
    <div className="flex h-[250px] flex-col items-center justify-center text-center">

      <div className="mb-3 rounded-full bg-[#F0F7FF] p-5 text-3xl text-[#7AACEB]">
        <FaChartPie />
      </div>

      <h3 className="font-bold text-gray-700">
        No data available
      </h3>

      <p className="mt-1 text-sm text-gray-400">
        Add some expenses to see your report.
      </p>

    </div>
  );
};

export default Reports;
