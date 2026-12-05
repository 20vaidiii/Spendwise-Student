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
  FaCoins,
  FaFire,
  FaTrophy,
  FaReceipt,
  FaChartPie,
  FaCheckCircle,
} from "react-icons/fa";

const API_URL = "/api";
const ADMIN_TOKEN_KEY = "spendwise_admin_token";

const defaultFinancialData = {
  monthlyIncome: 0,
  savingsGoal: 0,
  coins: 0,
  completedChallenges: [],
  streak: 0,
  badges: [],
  lastActivityDate: null,
};

const StudentDetails = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const [student, setStudent] = useState(null);

  const [financialData, setFinancialData] = useState(
    defaultFinancialData
  );

  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // =========================================
  // LOAD SINGLE STUDENT DETAILS FROM MONGODB
  // =========================================

  useEffect(() => {
    let isMounted = true;

    const loadStudent = async () => {
      try {
        setLoading(true);
        setError("");

        const token = sessionStorage.getItem(ADMIN_TOKEN_KEY);

        if (!token) {
          navigate("/admin/login", { replace: true });
          return;
        }

        // Fetch selected student using Student ID
        const response = await fetch(
          `${API_URL}/admin/students/${id}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );

        const data = await response.json();

        // Handle invalid or expired admin token
        if (
          response.status === 401 ||
          response.status === 403
        ) {
          sessionStorage.removeItem(ADMIN_TOKEN_KEY);
          sessionStorage.removeItem(
            "spendwise_admin_current_user"
          );

          navigate("/admin/login", { replace: true });
          return;
        }

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Failed to load student details"
          );
        }

        // Handle API response
        const foundStudent =
          data.student || data.data || data;

        if (!isMounted) return;

        if (
          !foundStudent ||
          !(foundStudent.id || foundStudent._id)
        ) {
          setStudent(null);

          setError(
            "This student account may have been deleted or no longer exists."
          );

          return;
        }

        // Normalize student ID
        const normalizedStudent = {
          ...foundStudent,
          id: foundStudent.id || foundStudent._id,
        };

        // Prepare financial data
        const savedFinancialData = {
          ...defaultFinancialData,
          ...(foundStudent.financialData || {}),
        };

        setStudent(normalizedStudent);

        setFinancialData({
          ...savedFinancialData,

          monthlyIncome:
            Number(savedFinancialData.monthlyIncome) || 0,

          savingsGoal:
            Number(savedFinancialData.savingsGoal) || 0,

          coins:
            Number(savedFinancialData.coins) || 0,

          streak:
            Number(savedFinancialData.streak) || 0,

          badges: Array.isArray(savedFinancialData.badges)
            ? savedFinancialData.badges
            : [],

          completedChallenges: Array.isArray(
            savedFinancialData.completedChallenges
          )
            ? savedFinancialData.completedChallenges
            : [],
        });

        // Load student's expenses
        setExpenses(
          Array.isArray(foundStudent.expenses)
            ? foundStudent.expenses
            : []
        );

      } catch (err) {
        console.error(
          "Failed to load student details:",
          err
        );

        if (isMounted) {
          setError(
            err.message ||
              "Something went wrong while loading student details."
          );

          setStudent(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadStudent();

    return () => {
      isMounted = false;
    };
  }, [id, navigate]);

  // =========================================
  // FINANCIAL CALCULATIONS
  // =========================================

  const analytics = useMemo(() => {
    const income =
      Number(financialData.monthlyIncome) || 0;

    const savingsGoal =
      Number(financialData.savingsGoal) || 0;

    const totalExpenses = expenses.reduce(
      (total, expense) =>
        total + (Number(expense.amount) || 0),
      0
    );

    const currentSavings = Math.max(
      income - totalExpenses,
      0
    );

    const savingsPercentage =
      savingsGoal > 0
        ? Math.min(
            (currentSavings / savingsGoal) * 100,
            100
          )
        : 0;

    return {
      income,
      savingsGoal,
      totalExpenses,
      currentSavings,
      savingsPercentage,
    };
  }, [financialData, expenses]);

  // =========================================
  // CATEGORY ANALYSIS
  // =========================================

  const categoryData = useMemo(() => {
    const categories = {};

    expenses.forEach((expense) => {
      const category = expense.category || "Other";

      const amount =
        Number(expense.amount) || 0;

      categories[category] =
        (categories[category] || 0) + amount;
    });

    return Object.entries(categories)
      .map(([category, amount]) => ({
        category,
        amount,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [expenses]);

  // =========================================
  // FORMATTERS
  // =========================================

  const formatCurrency = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN")}`;

  const formatDate = (date) => {
    if (!date) return "No date";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return String(date);
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // =========================================
  // LOADING
  // =========================================

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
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

  // =========================================
  // STUDENT NOT FOUND / ERROR
  // =========================================

  if (!student) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="w-full max-w-md rounded-3xl border border-[#C6EBFD] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FCE2DA] text-2xl text-[#EF99B4]">
            <FaUserGraduate />
          </div>

          <h2 className="mt-5 text-xl font-black text-gray-800">
            {error.toLowerCase().includes("deleted") ||
            error.toLowerCase().includes("not found")
              ? "Student Not Found"
              : "Unable to Load Student"}
          </h2>

          <p className="mt-2 text-sm text-gray-400">
            {error ||
              "Student information is not available."}
          </p>

          <button
            onClick={() => navigate("/admin/students")}
            className="mt-6 rounded-2xl bg-[#7AACEB] px-5 py-3 text-sm font-black text-white transition hover:scale-[1.02]"
          >
            Back to Students
          </button>
        </div>
      </div>
    );
  }

  // =========================================
  // MAIN UI
  // =========================================

  return (
    <div className="mx-auto max-w-[1500px] space-y-6">

      {/* BACK BUTTON */}

      <button
        onClick={() => navigate("/admin/students")}
        className="flex items-center gap-2 rounded-2xl border border-[#C6EBFD] bg-white px-4 py-3 text-sm font-bold text-gray-600 shadow-sm transition hover:-translate-x-1 hover:text-[#7AACEB]"
      >
        <FaArrowLeft />
        Back to Students
      </button>

      {/* PROFILE HEADER */}

      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-[#7AACEB] via-[#A9C9F2] to-[#EF99B4] p-6 text-white shadow-xl sm:p-8"
      >
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10" />

        <div className="absolute -bottom-28 left-1/2 h-60 w-60 rounded-full bg-white/10" />

        <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[1.5rem] bg-white/20 text-3xl font-black backdrop-blur-md">
              {student.name?.charAt(0)?.toUpperCase() || "S"}

              {student.profileImage && (
                <img
                  src={student.profileImage}
                  alt={`${student.name || "Student"} profile`}
                  className="absolute inset-0 h-full w-full rounded-[1.5rem] object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-black sm:text-3xl">
                  {student.name || "Student"}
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
                  Joined {formatDate(student.createdAt)}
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

      {/* FINANCIAL STAT CARDS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Monthly Income"
          value={formatCurrency(analytics.income)}
          icon={<FaMoneyBillWave />}
          iconBg="bg-[#E0FFFA]"
          iconColor="text-[#7AACEB]"
        />

        <StatCard
          title="Total Expenses"
          value={formatCurrency(analytics.totalExpenses)}
          icon={<FaWallet />}
          iconBg="bg-[#FCE2DA]"
          iconColor="text-[#EF99B4]"
        />

        <StatCard
          title="Current Savings"
          value={formatCurrency(analytics.currentSavings)}
          icon={<FaPiggyBank />}
          iconBg="bg-[#E0FFFA]"
          iconColor="text-[#7AACEB]"
        />

        <StatCard
          title="SpendWise Coins"
          value={financialData.coins}
          icon={<FaCoins />}
          iconBg="bg-[#FFF8DD]"
          iconColor="text-[#D4A72C]"
        />
      </div>

      {/* FINANCIAL HEALTH */}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

        {/* SAVINGS PROGRESS */}

        <motion.section
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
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
                  {Math.round(analytics.savingsPercentage)}%
                </p>

                <p className="mt-1 text-xs font-bold text-gray-400">
                  Savings goal progress
                </p>
              </div>

              <div className="text-right">
                <p className="text-sm font-black text-gray-700">
                  {formatCurrency(analytics.currentSavings)}
                </p>

                <p className="text-xs text-gray-400">
                  of {formatCurrency(analytics.savingsGoal)}
                </p>
              </div>
            </div>

            <div className="mt-5 h-4 overflow-hidden rounded-full bg-[#F1F5F8]">
              <motion.div
                initial={{ width: 0 }}
                animate={{
                  width: `${analytics.savingsPercentage}%`,
                }}
                transition={{ duration: 1 }}
                className="h-full rounded-full bg-gradient-to-r from-[#8ED8CC] to-[#7AACEB]"
              />
            </div>

            <div className="mt-4 flex items-center justify-between">
              <span className="text-xs font-bold text-gray-400">
                Savings target
              </span>

              <span className="text-sm font-black text-[#7AACEB]">
                {formatCurrency(analytics.savingsGoal)}
              </span>
            </div>
          </div>
        </motion.section>

        {/* FINANCIAL SUMMARY */}

        <motion.section
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-3xl border border-[#C6EBFD] bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-[#EF99B4]">
                Financial Overview
              </p>

              <h2 className="mt-1 text-xl font-black text-gray-800">
                Income & Spending
              </h2>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FCE2DA] text-[#EF99B4]">
              <FaChartPie />
            </div>
          </div>

          <div className="mt-6 space-y-5">
            <SummaryRow
              label="Monthly Income"
              value={formatCurrency(analytics.income)}
              color="bg-[#7AACEB]"
              percentage={analytics.income > 0 ? 100 : 0}
            />

            <SummaryRow
              label="Total Expenses"
              value={formatCurrency(analytics.totalExpenses)}
              color="bg-[#EF99B4]"
              percentage={
                analytics.income > 0
                  ? Math.min(
                      (analytics.totalExpenses / analytics.income) * 100,
                      100
                    )
                  : 0
              }
            />

            <SummaryRow
              label="Current Savings"
              value={formatCurrency(analytics.currentSavings)}
              color="bg-[#8ED8CC]"
              percentage={
                analytics.income > 0
                  ? Math.min(
                      (analytics.currentSavings / analytics.income) * 100,
                      100
                    )
                  : 0
              }
            />
          </div>
        </motion.section>
      </div>

      {/* GAMIFICATION */}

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
            value={financialData.coins}
            label="Coins"
            className="text-[#D4A72C]"
          />

          <MiniStat
            icon={<FaFire />}
            value={financialData.streak}
            label="Day Streak"
            className="text-[#EF99B4]"
          />

          <MiniStat
            icon={<FaTrophy />}
            value={financialData.badges.length}
            label="Badges"
            className="text-[#9B7FD4]"
          />

          <MiniStat
            icon={<FaCheckCircle />}
            value={financialData.completedChallenges.length}
            label="Challenges"
            className="text-[#7AACEB]"
          />
        </div>

        {/* EARNED BADGES */}

        <div className="mt-6">
          <p className="mb-3 text-xs font-black text-gray-600">
            Earned Badges
          </p>

          {financialData.badges.length === 0 ? (
            <div className="rounded-2xl bg-[#F8FBFF] p-5 text-center">
              <FaTrophy className="mx-auto text-xl text-gray-300" />

              <p className="mt-2 text-xs font-bold text-gray-400">
                No badges earned yet.
              </p>
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              {financialData.badges.map((badge, index) => (
                <div
                  key={`${badge}-${index}`}
                  className="flex items-center gap-2 rounded-2xl bg-[#FFF8DD] px-4 py-3"
                >
                  <FaTrophy className="text-[#D4A72C]" />

                  <span className="text-xs font-black text-gray-700">
                    {badge}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* EXPENSE CATEGORY ANALYSIS */}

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
            {categoryData.map((item, index) => {
              const max = categoryData[0]?.amount || 1;

              const percentage =
                (item.amount / max) * 100;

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
                      {formatCurrency(item.amount)}
                    </span>
                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-[#F1F5F8]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${percentage}%` }}
                      transition={{
                        duration: 0.8,
                        delay: index * 0.05,
                      }}
                      className="h-full rounded-full bg-gradient-to-r from-[#7AACEB] to-[#EF99B4]"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* EXPENSE HISTORY */}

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

        {expenses.length === 0 ? (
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
                {[...expenses]
                  .sort(
                    (a, b) =>
                      new Date(b.date || b.createdAt || 0) -
                      new Date(a.date || a.createdAt || 0)
                  )
                  .slice(0, 10)
                  .map((expense, index) => (
                    <tr
                      key={expense.id || expense._id || index}
                      className="border-b border-[#F2F6F8] last:border-0"
                    >
                      <td className="py-4">
                        <span className="rounded-xl bg-[#E0FFFA] px-3 py-2 text-[10px] font-black text-[#7AACEB]">
                          {expense.category || "Other"}
                        </span>
                      </td>

                      <td className="py-4 text-xs font-bold text-gray-600">
                        {expense.description || "Expense"}
                      </td>

                      <td className="py-4 text-xs text-gray-400">
                        {formatDate(
                          expense.date || expense.createdAt
                        )}
                      </td>

                      <td className="py-4 text-right text-sm font-black text-[#EF99B4]">
                        {formatCurrency(expense.amount)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ACCOUNT INFORMATION */}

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
            value={student.name || "Not available"}
          />

          <InfoItem
            label="Email"
            value={student.email || "Not available"}
          />

          <InfoItem
            label="Student ID"
            value={student.id || "Not available"}
          />

          <InfoItem
            label="Joined"
            value={formatDate(student.createdAt)}
          />
        </div>
      </section>
    </div>
  );
};

// =========================================
// STAT CARD
// =========================================

const StatCard = ({
  title,
  value,
  icon,
  iconBg,
  iconColor,
}) => (
  <motion.div
    whileHover={{ y: -5 }}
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

// =========================================
// MINI STAT
// =========================================

const MiniStat = ({
  icon,
  value,
  label,
  className,
}) => (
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

// =========================================
// SUMMARY ROW
// =========================================

const SummaryRow = ({
  label,
  value,
  color,
  percentage,
}) => (
  <div>
    <div className="mb-2 flex items-center justify-between">
      <span className="text-xs font-bold text-gray-500">
        {label}
      </span>

      <span className="text-sm font-black text-gray-700">
        {value}
      </span>
    </div>

    <div className="h-3 overflow-hidden rounded-full bg-[#F1F5F8]">
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${percentage}%` }}
        transition={{ duration: 0.8 }}
        className={`h-full rounded-full ${color}`}
      />
    </div>
  </div>
);

// =========================================
// INFO ITEM
// =========================================

const InfoItem = ({ label, value }) => (
  <div className="rounded-2xl bg-white p-4">
    <p className="text-[9px] font-black uppercase tracking-wider text-gray-400">
      {label}
    </p>

    <p className="mt-2 break-words text-sm font-black text-gray-700">
      {value}
    </p>
  </div>
);

export default StudentDetails;