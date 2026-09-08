import React, {
    useEffect,
    useMemo,
    useState,
  } from "react";
  
  import { motion } from "framer-motion";
  
  import {
    FaUsers,
    FaMoneyBillWave,
    FaWallet,
    FaPiggyBank,
    FaBullseye,
    FaCoins,
    FaFire,
    FaReceipt,
    FaArrowUp,
    FaArrowDown,
    FaUserGraduate,
    FaChartLine,
    FaTrophy,
    FaEye,
    FaSearch,
    FaSyncAlt,
  } from "react-icons/fa";
  
  import { useNavigate } from "react-router-dom";
  
  import { useAdminAuth } from "../context/AdminAuthContext";
  
  /* =====================================================
     STORAGE KEYS
  ===================================================== */
  
  const USERS_KEY = "spendwise_users";
  
  const getUserDataKey = (userId) =>
    `spendwise_data_${userId}`;
  
  const getGoalsKey = (userId) =>
    `spendwise_goals_${userId}`;
  
  /* =====================================================
     DEFAULT DATA
  ===================================================== */
  
  const getDefaultFinancialData = () => ({
    monthlyIncome: 0,
    expenses: [],
    budget: 0,
    savingsGoal: 0,
    coins: 0,
    completedChallenges: [],
    streak: 0,
    badges: [],
    lastActivityDate: null,
  });
  
  /* =====================================================
     SAFE JSON
  ===================================================== */
  
  const safeParse = (value, fallback) => {
    try {
      return value
        ? JSON.parse(value)
        : fallback;
    } catch {
      return fallback;
    }
  };
  
  /* =====================================================
     ADMIN DASHBOARD
  ===================================================== */
  
  const AdminDashboard = () => {
    const navigate = useNavigate();
  
    const {
      admin,
      logoutAdmin,
    } = useAdminAuth();
  
    const [users, setUsers] = useState([]);
  
    const [financialData, setFinancialData] =
      useState({});
  
    const [goalsData, setGoalsData] =
      useState({});
  
    const [searchTerm, setSearchTerm] =
      useState("");
  
    const [loading, setLoading] =
      useState(true);
  
    /* =====================================================
       LOAD DATA
    ===================================================== */
  
    const loadDashboardData = () => {
      try {
        setLoading(true);
  
        const storedUsers = safeParse(
          localStorage.getItem(USERS_KEY),
          []
        );
  
        const validUsers =
          Array.isArray(storedUsers)
            ? storedUsers
            : [];
  
        const financial = {};
        const goals = {};
  
        validUsers.forEach((user) => {
          if (!user?.id) return;
  
          const savedData =
            safeParse(
              localStorage.getItem(
                getUserDataKey(user.id)
              ),
              {}
            );
  
          financial[user.id] = {
            ...getDefaultFinancialData(),
            ...savedData,
            expenses:
              Array.isArray(
                savedData.expenses
              )
                ? savedData.expenses
                : [],
          };
  
          const savedGoals =
            safeParse(
              localStorage.getItem(
                getGoalsKey(user.id)
              ),
              []
            );
  
          goals[user.id] =
            Array.isArray(savedGoals)
              ? savedGoals
              : [];
        });
  
        setUsers(validUsers);
        setFinancialData(financial);
        setGoalsData(goals);
      } catch (error) {
        console.error(
          "Failed to load admin dashboard:",
          error
        );
  
        setUsers([]);
        setFinancialData({});
        setGoalsData({});
      } finally {
        setLoading(false);
      }
    };
  
    /* =====================================================
       INITIAL LOAD + LIVE REFRESH
    ===================================================== */
  
    useEffect(() => {
      loadDashboardData();
  
      const refreshData = () => {
        loadDashboardData();
      };
  
      window.addEventListener(
        "spendwise-data-updated",
        refreshData
      );
  
      window.addEventListener(
        "spendwise-goals-updated",
        refreshData
      );
  
      window.addEventListener(
        "spendwise-admin-users-updated",
        refreshData
      );
  
      window.addEventListener(
        "storage",
        refreshData
      );
  
      return () => {
        window.removeEventListener(
          "spendwise-data-updated",
          refreshData
        );
  
        window.removeEventListener(
          "spendwise-goals-updated",
          refreshData
        );
  
        window.removeEventListener(
          "spendwise-admin-users-updated",
          refreshData
        );
  
        window.removeEventListener(
          "storage",
          refreshData
        );
      };
    }, []);
  
    /* =====================================================
       STUDENT SUMMARY
    ===================================================== */
  
    const getSummary = (user) => {
      const data =
        financialData[user.id] ||
        getDefaultFinancialData();
  
      const income =
        Number(data.monthlyIncome) || 0;
  
      const budget =
        Number(data.budget) || 0;
  
      const savingsGoal =
        Number(data.savingsGoal) || 0;
  
      const expenses =
        Array.isArray(data.expenses)
          ? data.expenses
          : [];
  
      const totalExpenses =
        expenses.reduce(
          (sum, expense) =>
            sum +
            (Number(expense.amount) || 0),
          0
        );
  
      const currentSavings =
        Math.max(
          income - totalExpenses,
          0
        );
  
      const goals =
        goalsData[user.id] || [];
  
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
        goals,
        completedGoals,
        coins:
          Number(data.coins) || 0,
        streak:
          Number(data.streak) || 0,
        badges:
          Array.isArray(data.badges)
            ? data.badges
            : [],
      };
    };
  
    /* =====================================================
       USERS WITH SUMMARY
    ===================================================== */
  
    const students = useMemo(() => {
      return users.map((user) => ({
        ...user,
        summary: getSummary(user),
      }));
    }, [
      users,
      financialData,
      goalsData,
    ]);
  
    /* =====================================================
       GLOBAL ANALYTICS
    ===================================================== */
  
    const analytics = useMemo(() => {
      const totalIncome =
        students.reduce(
          (sum, student) =>
            sum +
            student.summary.income,
          0
        );
  
      const totalExpenses =
        students.reduce(
          (sum, student) =>
            sum +
            student.summary.totalExpenses,
          0
        );
  
      const totalSavings =
        students.reduce(
          (sum, student) =>
            sum +
            student.summary.currentSavings,
          0
        );
  
      const totalBudget =
        students.reduce(
          (sum, student) =>
            sum +
            student.summary.budget,
          0
        );
  
      const totalGoals =
        students.reduce(
          (sum, student) =>
            sum +
            student.summary.goals.length,
          0
        );
  
      const completedGoals =
        students.reduce(
          (sum, student) =>
            sum +
            student.summary
              .completedGoals,
          0
        );
  
      const totalCoins =
        students.reduce(
          (sum, student) =>
            sum +
            student.summary.coins,
          0
        );
  
      const totalExpenseRecords =
        students.reduce(
          (sum, student) =>
            sum +
            student.summary
              .expenses.length,
          0
        );
  
      const activeStudents =
        students.filter(
          (student) =>
            student.summary.streak > 0
        ).length;
  
      const averageIncome =
        students.length > 0
          ? totalIncome /
            students.length
          : 0;
  
      const averageExpense =
        students.length > 0
          ? totalExpenses /
            students.length
          : 0;
  
      const averageSavings =
        students.length > 0
          ? totalSavings /
            students.length
          : 0;
  
      return {
        totalIncome,
        totalExpenses,
        totalSavings,
        totalBudget,
        totalGoals,
        completedGoals,
        totalCoins,
        totalExpenseRecords,
        activeStudents,
        averageIncome,
        averageExpense,
        averageSavings,
      };
    }, [students]);
  
    /* =====================================================
       EXPENSE CATEGORY ANALYTICS
    ===================================================== */
  
    const categoryAnalytics = useMemo(() => {
      const categoryTotals = {};
  
      students.forEach((student) => {
        student.summary.expenses.forEach(
          (expense) => {
            const category =
              expense.category ||
              "Other";
  
            const amount =
              Number(expense.amount) ||
              0;
  
            categoryTotals[category] =
              (categoryTotals[category] ||
                0) + amount;
          }
        );
      });
  
      return Object.entries(
        categoryTotals
      )
        .map(
          ([category, amount]) => ({
            category,
            amount,
          })
        )
        .sort(
          (a, b) =>
            b.amount - a.amount
        )
        .slice(0, 6);
    }, [students]);
  
    /* =====================================================
       TOP SPENDERS
    ===================================================== */
  
    const topSpenders = useMemo(() => {
      return [...students]
        .sort(
          (a, b) =>
            b.summary.totalExpenses -
            a.summary.totalExpenses
        )
        .slice(0, 5);
    }, [students]);
  
    /* =====================================================
       TOP SAVERS
    ===================================================== */
  
    const topSavers = useMemo(() => {
      return [...students]
        .sort(
          (a, b) =>
            b.summary.currentSavings -
            a.summary.currentSavings
        )
        .slice(0, 5);
    }, [students]);
  
    /* =====================================================
       MOST ACTIVE
    ===================================================== */
  
    const mostActive = useMemo(() => {
      return [...students]
        .sort(
          (a, b) =>
            b.summary.streak -
            a.summary.streak
        )
        .slice(0, 5);
    }, [students]);
  
    /* =====================================================
       SEARCH
    ===================================================== */
  
    const searchedStudents = useMemo(() => {
      const search =
        searchTerm
          .trim()
          .toLowerCase();
  
      if (!search) {
        return students.slice(0, 6);
      }
  
      return students
        .filter((student) =>
          [
            student.name,
            student.email,
          ]
            .filter(Boolean)
            .some((value) =>
              String(value)
                .toLowerCase()
                .includes(search)
            )
        )
        .slice(0, 6);
    }, [
      students,
      searchTerm,
    ]);
  
    /* =====================================================
       CURRENCY
    ===================================================== */
  
    const formatCurrency = (amount) =>
      `₹${Number(
        amount || 0
      ).toLocaleString("en-IN")}`;
  
    /* =====================================================
       LOGOUT
    ===================================================== */
  
    const handleLogout = () => {
      logoutAdmin();
  
      navigate(
        "/admin/login",
        {
          replace: true,
        }
      );
    };
  
    /* =====================================================
       PROGRESS WIDTH
    ===================================================== */
  
    const getPercentage = (
      value,
      total
    ) => {
      if (!total) return 0;
  
      return Math.min(
        (value / total) * 100,
        100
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
            <FaChartLine />
          </motion.div>
        </div>
      );
    }
  
    return (
      <div className="mx-auto max-w-[1600px] space-y-6">
  
        {/* =================================================
            WELCOME HEADER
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
          {/* Decorative circles */}
  
          <div className="absolute -right-10 -top-20 h-60 w-60 rounded-full bg-white/10" />
  
          <div className="absolute -bottom-28 right-48 h-64 w-64 rounded-full bg-white/10" />
  
          <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
  
            <div>
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 text-xl backdrop-blur-md">
                  <FaUserGraduate />
                </div>
  
                <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur-md">
                  Admin Panel
                </span>
              </div>
  
              <h1 className="text-2xl font-black sm:text-3xl">
                Welcome back,{" "}
                {admin?.name ||
                  "Admin"} 👋
              </h1>
  
              <p className="mt-2 max-w-2xl text-sm leading-6 text-white/80">
                Here's what's happening
                across your SpendWise
                student community.
              </p>
            </div>
  
            <button
              onClick={loadDashboardData}
              className="flex w-fit items-center gap-2 rounded-2xl bg-white/20 px-4 py-3 text-sm font-bold backdrop-blur-md transition hover:bg-white/30"
            >
              <FaSyncAlt />
              Refresh Data
            </button>
  
          </div>
        </motion.section>
  
        {/* =================================================
            MAIN STAT CARDS
        ================================================= */}
  
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
  
          {/* STUDENTS */}
  
          <motion.div
            whileHover={{
              y: -5,
            }}
            className="rounded-3xl border border-[#C6EBFD] bg-white p-5 shadow-sm"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">
                  Total Students
                </p>
  
                <h2 className="mt-2 text-3xl font-black text-gray-800">
                  {students.length}
                </h2>
  
                <p className="mt-2 flex items-center gap-1 text-xs font-bold text-green-500">
                  <FaArrowUp />
                  {analytics.activeStudents} active
                </p>
              </div>
  
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E0FFFA] text-[#7AACEB]">
                <FaUsers />
              </div>
            </div>
          </motion.div>
  
          {/* INCOME */}
  
          <motion.div
            whileHover={{
              y: -5,
            }}
            className="rounded-3xl border border-[#C6EBFD] bg-white p-5 shadow-sm"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">
                  Total Income
                </p>
  
                <h2 className="mt-2 text-2xl font-black text-gray-800">
                  {formatCurrency(
                    analytics.totalIncome
                  )}
                </h2>
  
                <p className="mt-2 text-xs font-bold text-[#7AACEB]">
                  Avg.{" "}
                  {formatCurrency(
                    analytics.averageIncome
                  )}
                </p>
              </div>
  
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E0FFFA] text-[#7AACEB]">
                <FaMoneyBillWave />
              </div>
            </div>
          </motion.div>
  
          {/* EXPENSES */}
  
          <motion.div
            whileHover={{
              y: -5,
            }}
            className="rounded-3xl border border-[#C6EBFD] bg-white p-5 shadow-sm"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">
                  Total Expenses
                </p>
  
                <h2 className="mt-2 text-2xl font-black text-gray-800">
                  {formatCurrency(
                    analytics.totalExpenses
                  )}
                </h2>
  
                <p className="mt-2 text-xs font-bold text-[#EF99B4]">
                  {analytics.totalExpenseRecords} records
                </p>
              </div>
  
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FCE2DA] text-[#EF99B4]">
                <FaWallet />
              </div>
            </div>
          </motion.div>
  
          {/* SAVINGS */}
  
          <motion.div
            whileHover={{
              y: -5,
            }}
            className="rounded-3xl border border-[#C6EBFD] bg-white p-5 shadow-sm"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">
                  Total Savings
                </p>
  
                <h2 className="mt-2 text-2xl font-black text-gray-800">
                  {formatCurrency(
                    analytics.totalSavings
                  )}
                </h2>
  
                <p className="mt-2 text-xs font-bold text-[#7AACEB]">
                  Avg.{" "}
                  {formatCurrency(
                    analytics.averageSavings
                  )}
                </p>
              </div>
  
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E0FFFA] text-[#7AACEB]">
                <FaPiggyBank />
              </div>
            </div>
          </motion.div>
        </div>
  
        {/* =================================================
            FINANCIAL OVERVIEW
        ================================================= */}
  
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
  
          {/* INCOME VS EXPENSE */}
  
          <section className="rounded-3xl border border-[#C6EBFD] bg-white p-6 shadow-sm xl:col-span-2">
  
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-[#7AACEB]">
                  Platform Analytics
                </p>
  
                <h2 className="mt-1 text-xl font-black text-gray-800">
                  Income vs Expenses
                </h2>
              </div>
  
              <div className="flex items-center gap-4 text-[10px] font-bold text-gray-400">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#7AACEB]" />
                  Income
                </span>
  
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#EF99B4]" />
                  Expenses
                </span>
              </div>
            </div>
  
            <div className="mt-8 space-y-7">
  
              {/* INCOME BAR */}
  
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-bold text-gray-600">
                    Total Income
                  </span>
  
                  <span className="text-sm font-black text-gray-800">
                    {formatCurrency(
                      analytics.totalIncome
                    )}
                  </span>
                </div>
  
                <div className="h-5 overflow-hidden rounded-full bg-[#F3F7FA]">
                  <motion.div
                    initial={{
                      width: 0,
                    }}
                    animate={{
                      width: `${getPercentage(
                        analytics.totalIncome,
                        Math.max(
                          analytics.totalIncome,
                          analytics.totalExpenses
                        )
                      )}%`,
                    }}
                    transition={{
                      duration: 1,
                    }}
                    className="h-full rounded-full bg-gradient-to-r from-[#7AACEB] to-[#A8CDF5]"
                  />
                </div>
              </div>
  
              {/* EXPENSE BAR */}
  
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-bold text-gray-600">
                    Total Expenses
                  </span>
  
                  <span className="text-sm font-black text-gray-800">
                    {formatCurrency(
                      analytics.totalExpenses
                    )}
                  </span>
                </div>
  
                <div className="h-5 overflow-hidden rounded-full bg-[#F3F7FA]">
                  <motion.div
                    initial={{
                      width: 0,
                    }}
                    animate={{
                      width: `${getPercentage(
                        analytics.totalExpenses,
                        Math.max(
                          analytics.totalIncome,
                          analytics.totalExpenses
                        )
                      )}%`,
                    }}
                    transition={{
                      duration: 1,
                      delay: 0.15,
                    }}
                    className="h-full rounded-full bg-gradient-to-r from-[#EF99B4] to-[#F5B6C9]"
                  />
                </div>
              </div>
  
              {/* SAVINGS BAR */}
  
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-bold text-gray-600">
                    Current Savings
                  </span>
  
                  <span className="text-sm font-black text-gray-800">
                    {formatCurrency(
                      analytics.totalSavings
                    )}
                  </span>
                </div>
  
                <div className="h-5 overflow-hidden rounded-full bg-[#F3F7FA]">
                  <motion.div
                    initial={{
                      width: 0,
                    }}
                    animate={{
                      width: `${getPercentage(
                        analytics.totalSavings,
                        Math.max(
                          analytics.totalIncome,
                          1
                        )
                      )}%`,
                    }}
                    transition={{
                      duration: 1,
                      delay: 0.3,
                    }}
                    className="h-full rounded-full bg-gradient-to-r from-[#8ED8CC] to-[#7AACEB]"
                  />
                </div>
              </div>
  
            </div>
  
            {/* BOTTOM NUMBERS */}
  
            <div className="mt-8 grid grid-cols-3 gap-3">
  
              <div className="rounded-2xl bg-[#F8FBFF] p-4 text-center">
                <FaMoneyBillWave className="mx-auto text-[#7AACEB]" />
  
                <p className="mt-2 text-[10px] font-black uppercase text-gray-400">
                  Budget
                </p>
  
                <p className="mt-1 text-sm font-black text-gray-700">
                  {formatCurrency(
                    analytics.totalBudget
                  )}
                </p>
              </div>
  
              <div className="rounded-2xl bg-[#F8FBFF] p-4 text-center">
                <FaBullseye className="mx-auto text-[#9B7FD4]" />
  
                <p className="mt-2 text-[10px] font-black uppercase text-gray-400">
                  Goals
                </p>
  
                <p className="mt-1 text-sm font-black text-gray-700">
                  {analytics.totalGoals}
                </p>
              </div>
  
              <div className="rounded-2xl bg-[#F8FBFF] p-4 text-center">
                <FaCoins className="mx-auto text-[#D4A72C]" />
  
                <p className="mt-2 text-[10px] font-black uppercase text-gray-400">
                  Coins
                </p>
  
                <p className="mt-1 text-sm font-black text-gray-700">
                  {analytics.totalCoins}
                </p>
              </div>
  
            </div>
          </section>
  
          {/* GOALS OVERVIEW */}
  
          <section className="rounded-3xl border border-[#C6EBFD] bg-white p-6 shadow-sm">
  
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-[#EF99B4]">
                  Goals
                </p>
  
                <h2 className="mt-1 text-xl font-black text-gray-800">
                  Goal Progress
                </h2>
              </div>
  
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F3EEFF] text-[#9B7FD4]">
                <FaBullseye />
              </div>
            </div>
  
            <div className="mt-7 flex items-center gap-5">
  
              <div
                className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full"
                style={{
                  background: `conic-gradient(#7AACEB ${
                    analytics.totalGoals > 0
                      ? (analytics.completedGoals /
                          analytics.totalGoals) *
                        100
                      : 0
                  }%, #EEF4F7 0)`,
                }}
              >
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white">
                  <span className="text-xl font-black text-gray-800">
                    {analytics.totalGoals >
                    0
                      ? Math.round(
                          (analytics.completedGoals /
                            analytics.totalGoals) *
                            100
                        )
                      : 0}
                    %
                  </span>
                </div>
              </div>
  
              <div>
                <p className="text-2xl font-black text-gray-800">
                  {
                    analytics.completedGoals
                  }
                </p>
  
                <p className="text-xs font-bold text-gray-400">
                  Completed goals
                </p>
  
                <p className="mt-3 text-2xl font-black text-gray-800">
                  {
                    analytics.totalGoals -
                      analytics.completedGoals
                  }
                </p>
  
                <p className="text-xs font-bold text-gray-400">
                  Goals in progress
                </p>
              </div>
  
            </div>
  
            <div className="mt-7 rounded-2xl bg-[#F8FBFF] p-4">
              <div className="flex items-center gap-3">
                <FaTrophy className="text-[#D4A72C]" />
  
                <div>
                  <p className="text-xs font-black text-gray-700">
                    Keep students motivated!
                  </p>
  
                  <p className="mt-1 text-[10px] text-gray-400">
                    Track their savings
                    journey and celebrate
                    completed goals.
                  </p>
                </div>
              </div>
            </div>
  
          </section>
        </div>
  
        {/* =================================================
            CATEGORY ANALYTICS
        ================================================= */}
  
        <section className="rounded-3xl border border-[#C6EBFD] bg-white p-6 shadow-sm">
  
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-[#7AACEB]">
                Spending Behavior
              </p>
  
              <h2 className="mt-1 text-xl font-black text-gray-800">
                Top Expense Categories
              </h2>
            </div>
  
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FCE2DA] text-[#EF99B4]">
              <FaReceipt />
            </div>
          </div>
  
          {categoryAnalytics.length === 0 ? (
            <div className="mt-7 rounded-2xl bg-[#F8FBFF] p-8 text-center">
              <FaReceipt className="mx-auto text-2xl text-gray-300" />
  
              <p className="mt-3 text-sm font-bold text-gray-400">
                No expense data available yet.
              </p>
            </div>
          ) : (
            <div className="mt-7 grid gap-5 md:grid-cols-2">
  
              {categoryAnalytics.map(
                (item, index) => {
                  const maxAmount =
                    categoryAnalytics[0]
                      ?.amount || 1;
  
                  const percentage =
                    (item.amount /
                      maxAmount) *
                    100;
  
                  return (
                    <motion.div
                      key={
                        item.category
                      }
                      initial={{
                        opacity: 0,
                        x: -15,
                      }}
                      animate={{
                        opacity: 1,
                        x: 0,
                      }}
                      transition={{
                        delay:
                          index * 0.08,
                      }}
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E0FFFA] text-[10px] font-black text-[#7AACEB]">
                            {index + 1}
                          </span>
  
                          <span className="text-sm font-bold text-gray-600">
                            {
                              item.category
                            }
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
                              index *
                              0.08,
                          }}
                          className="h-full rounded-full bg-gradient-to-r from-[#7AACEB] to-[#EF99B4]"
                        />
                      </div>
                    </motion.div>
                  );
                }
              )}
  
            </div>
          )}
        </section>
  
        {/* =================================================
            TOP STUDENTS
        ================================================= */}
  
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
  
          {/* TOP SPENDERS */}
  
          <section className="rounded-3xl border border-[#C6EBFD] bg-white p-6 shadow-sm">
  
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-[#EF99B4]">
                  Spending
                </p>
  
                <h2 className="mt-1 text-lg font-black text-gray-800">
                  Top Spenders
                </h2>
              </div>
  
              <FaWallet className="text-[#EF99B4]" />
            </div>
  
            <div className="mt-5 space-y-3">
              {topSpenders.length === 0 ? (
                <p className="py-5 text-center text-xs text-gray-400">
                  No students yet.
                </p>
              ) : (
                topSpenders.map(
                  (
                    student,
                    index
                  ) => (
                    <div
                      key={
                        student.id
                      }
                      className="flex items-center gap-3 rounded-2xl bg-[#F8FBFF] p-3"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#7AACEB] to-[#EF99B4] text-xs font-black text-white">
                        {index + 1}
                      </div>
  
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-gray-700">
                          {student.name ||
                            "Student"}
                        </p>
  
                        <p className="truncate text-[10px] text-gray-400">
                          {
                            student.email
                          }
                        </p>
                      </div>
  
                      <p className="text-xs font-black text-[#EF99B4]">
                        {formatCurrency(
                          student
                            .summary
                            .totalExpenses
                        )}
                      </p>
                    </div>
                  )
                )
              )}
            </div>
  
          </section>
  
          {/* TOP SAVERS */}
  
          <section className="rounded-3xl border border-[#C6EBFD] bg-white p-6 shadow-sm">
  
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-[#7AACEB]">
                  Savings
                </p>
  
                <h2 className="mt-1 text-lg font-black text-gray-800">
                  Top Savers
                </h2>
              </div>
  
              <FaPiggyBank className="text-[#7AACEB]" />
            </div>
  
            <div className="mt-5 space-y-3">
              {topSavers.length === 0 ? (
                <p className="py-5 text-center text-xs text-gray-400">
                  No students yet.
                </p>
              ) : (
                topSavers.map(
                  (
                    student,
                    index
                  ) => (
                    <div
                      key={
                        student.id
                      }
                      className="flex items-center gap-3 rounded-2xl bg-[#F8FBFF] p-3"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E0FFFA] text-xs font-black text-[#7AACEB]">
                        {index + 1}
                      </div>
  
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-gray-700">
                          {student.name ||
                            "Student"}
                        </p>
  
                        <p className="truncate text-[10px] text-gray-400">
                          {
                            student.email
                          }
                        </p>
                      </div>
  
                      <p className="text-xs font-black text-[#7AACEB]">
                        {formatCurrency(
                          student
                            .summary
                            .currentSavings
                        )}
                      </p>
                    </div>
                  )
                )
              )}
            </div>
  
          </section>
  
          {/* ACTIVE */}
  
          <section className="rounded-3xl border border-[#C6EBFD] bg-white p-6 shadow-sm">
  
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-[#EF99B4]">
                  Engagement
                </p>
  
                <h2 className="mt-1 text-lg font-black text-gray-800">
                  Most Active
                </h2>
              </div>
  
              <FaFire className="text-[#EF99B4]" />
            </div>
  
            <div className="mt-5 space-y-3">
              {mostActive.length === 0 ? (
                <p className="py-5 text-center text-xs text-gray-400">
                  No activity yet.
                </p>
              ) : (
                mostActive.map(
                  (
                    student,
                    index
                  ) => (
                    <div
                      key={
                        student.id
                      }
                      className="flex items-center gap-3 rounded-2xl bg-[#F8FBFF] p-3"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FCE2DA] text-xs font-black text-[#EF99B4]">
                        {index + 1}
                      </div>
  
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-gray-700">
                          {student.name ||
                            "Student"}
                        </p>
  
                        <p className="truncate text-[10px] text-gray-400">
                          {
                            student.email
                          }
                        </p>
                      </div>
  
                      <span className="rounded-lg bg-[#FCE2DA] px-2 py-1 text-[10px] font-black text-[#EF99B4]">
                        🔥{" "}
                        {
                          student
                            .summary
                            .streak
                        }
                      </span>
                    </div>
                  )
                )
              )}
            </div>
  
          </section>
        </div>
  
        {/* =================================================
            STUDENT PREVIEW
        ================================================= */}
  
        <section className="rounded-3xl border border-[#C6EBFD] bg-white p-6 shadow-sm">
  
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
  
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-[#7AACEB]">
                Student Overview
              </p>
  
              <h2 className="mt-1 text-xl font-black text-gray-800">
                Registered Students
              </h2>
            </div>
  
            <button
              onClick={() =>
                navigate(
                  "/admin/students"
                )
              }
              className="flex w-fit items-center gap-2 rounded-2xl bg-[#E0FFFA] px-4 py-3 text-xs font-black text-[#7AACEB] transition hover:scale-[1.02]"
            >
              View All Students
              <FaEye />
            </button>
  
          </div>
  
          {/* SEARCH */}
  
          <div className="relative mt-5">
            <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-xs text-gray-400" />
  
            <input
              type="text"
              value={searchTerm}
              onChange={(event) =>
                setSearchTerm(
                  event.target.value
                )
              }
              placeholder="Search student by name or email..."
              className="w-full rounded-2xl border border-[#C6EBFD] bg-[#F8FBFF] py-3.5 pl-10 pr-4 text-sm outline-none transition focus:border-[#7AACEB] focus:ring-2 focus:ring-[#C6EBFD]"
            />
          </div>
  
          {/* STUDENT LIST */}
  
          <div className="mt-5 space-y-3">
  
            {searchedStudents.length ===
            0 ? (
              <div className="rounded-2xl bg-[#F8FBFF] p-8 text-center">
                <FaUsers className="mx-auto text-2xl text-gray-300" />
  
                <p className="mt-3 text-sm font-bold text-gray-400">
                  No students found.
                </p>
              </div>
            ) : (
              searchedStudents.map(
                (student) => (
                  <div
                    key={student.id}
                    className="flex flex-col gap-4 rounded-2xl border border-[#EEF5F8] bg-[#F8FBFF] p-4 sm:flex-row sm:items-center"
                  >
  
                    {/* PROFILE */}
  
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#7AACEB] to-[#EF99B4] font-black text-white">
                        {student.name
                          ?.charAt(0)
                          ?.toUpperCase() ||
                          "S"}
                      </div>
  
                      <div className="min-w-0">
                        <p className="truncate text-sm font-black text-gray-700">
                          {student.name ||
                            "Unnamed Student"}
                        </p>
  
                        <p className="truncate text-xs text-gray-400">
                          {
                            student.email
                          }
                        </p>
                      </div>
                    </div>
  
                    {/* INCOME */}
  
                    <div className="sm:w-32">
                      <p className="text-[9px] font-black uppercase text-gray-400">
                        Income
                      </p>
  
                      <p className="mt-1 text-xs font-black text-gray-700">
                        {formatCurrency(
                          student
                            .summary
                            .income
                        )}
                      </p>
                    </div>
  
                    {/* EXPENSE */}
  
                    <div className="sm:w-32">
                      <p className="text-[9px] font-black uppercase text-gray-400">
                        Expenses
                      </p>
  
                      <p className="mt-1 text-xs font-black text-gray-700">
                        {formatCurrency(
                          student
                            .summary
                            .totalExpenses
                        )}
                      </p>
                    </div>
  
                    {/* SAVINGS */}
  
                    <div className="sm:w-32">
                      <p className="text-[9px] font-black uppercase text-gray-400">
                        Savings
                      </p>
  
                      <p className="mt-1 text-xs font-black text-[#7AACEB]">
                        {formatCurrency(
                          student
                            .summary
                            .currentSavings
                        )}
                      </p>
                    </div>
  
                    {/* ACTIVITY */}
  
                    <div>
                      <span className="rounded-xl bg-[#FCE2DA] px-3 py-2 text-[10px] font-black text-[#EF99B4]">
                        🔥{" "}
                        {
                          student
                            .summary
                            .streak
                        }
                      </span>
                    </div>
  
                  </div>
                )
              )
            )}
  
          </div>
        </section>
  
        {/* =================================================
            FOOTER INSIGHT
        ================================================= */}
  
        <motion.div
          initial={{
            opacity: 0,
          }}
          animate={{
            opacity: 1,
          }}
          className="flex flex-col gap-3 rounded-3xl border border-[#C6EBFD] bg-gradient-to-r from-[#E0FFFA] via-white to-[#FCE2DA] p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-[#7AACEB] shadow-sm">
              <FaChartLine />
            </div>
  
            <div>
              <p className="text-sm font-black text-gray-700">
                SpendWise Platform Insight
              </p>
  
              <p className="text-xs text-gray-400">
                {analytics.totalExpenseRecords} expense
                records across{" "}
                {students.length} registered students.
              </p>
            </div>
          </div>
  
          <div className="flex gap-5">
            <div>
              <p className="text-[9px] font-black uppercase text-gray-400">
                Active
              </p>
  
              <p className="text-sm font-black text-[#EF99B4]">
                {analytics.activeStudents}
              </p>
            </div>
  
            <div>
              <p className="text-[9px] font-black uppercase text-gray-400">
                Goals
              </p>
  
              <p className="text-sm font-black text-[#7AACEB]">
                {analytics.totalGoals}
              </p>
            </div>
  
            <div>
              <p className="text-[9px] font-black uppercase text-gray-400">
                Coins
              </p>
  
              <p className="text-sm font-black text-[#D4A72C]">
                {analytics.totalCoins}
              </p>
            </div>
          </div>
        </motion.div>
  
      </div>
    );
  };
  
  export default AdminDashboard;