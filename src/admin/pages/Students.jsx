import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

import {
  FaUsers,
  FaUserCheck,
  FaBullseye,
  FaMoneyBillWave,
  FaSearch,
  FaEye,
  FaTrash,
  FaTimes,
  FaWallet,
  FaPiggyBank,
  FaCoins,
  FaFire,
  FaChartLine,
  FaSortAmountDown,
  FaFilter,
  FaCalendarAlt,
  FaEnvelope,
  FaIdCard,
  FaExclamationTriangle,
  FaSyncAlt,
} from "react-icons/fa";

/* =========================================================
   STORAGE HELPERS
========================================================= */

const USERS_KEY = "spendwise_users";

const getUsers = () => {
  try {
    const storedUsers = localStorage.getItem(USERS_KEY);

    if (!storedUsers) {
      return [];
    }

    const parsedUsers = JSON.parse(storedUsers);

    return Array.isArray(parsedUsers) ? parsedUsers : [];
  } catch (error) {
    console.error("Failed to load students:", error);
    return [];
  }
};

const getStudentData = (studentId) => {
  try {
    const storedData = localStorage.getItem(
      `spendwise_data_${studentId}`
    );

    if (!storedData) {
      return {
        monthlyIncome: 0,
        expenses: [],
        budget: 0,
        savingsGoal: 0,
        coins: 0,
        streak: 0,
        badges: [],
        completedChallenges: [],
      };
    }

    const parsedData = JSON.parse(storedData);

    return {
      monthlyIncome: Number(parsedData?.monthlyIncome) || 0,
      expenses: Array.isArray(parsedData?.expenses)
        ? parsedData.expenses
        : [],
      budget: Number(parsedData?.budget) || 0,
      savingsGoal: Number(parsedData?.savingsGoal) || 0,
      coins: Number(parsedData?.coins) || 0,
      streak: Number(parsedData?.streak) || 0,
      badges: Array.isArray(parsedData?.badges)
        ? parsedData.badges
        : [],
      completedChallenges: Array.isArray(
        parsedData?.completedChallenges
      )
        ? parsedData.completedChallenges
        : [],
    };
  } catch (error) {
    console.error(
      `Failed to load data for student ${studentId}:`,
      error
    );

    return {
      monthlyIncome: 0,
      expenses: [],
      budget: 0,
      savingsGoal: 0,
      coins: 0,
      streak: 0,
      badges: [],
      completedChallenges: [],
    };
  }
};

const getStudentGoals = (studentId) => {
  try {
    const storedGoals = localStorage.getItem(
      `spendwise_goals_${studentId}`
    );

    if (!storedGoals) {
      return [];
    }

    const parsedGoals = JSON.parse(storedGoals);

    return Array.isArray(parsedGoals) ? parsedGoals : [];
  } catch (error) {
    console.error(
      `Failed to load goals for student ${studentId}:`,
      error
    );

    return [];
  }
};

/* =========================================================
   MAIN COMPONENT
========================================================= */

const Students = () => {
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sortBy, setSortBy] = useState("name");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  /* =======================================================
     LOAD STUDENTS
  ======================================================= */

  const loadStudents = useCallback(() => {
    const users = getUsers();

    const enrichedStudents = users.map((user) => {
      const data = getStudentData(user.id);
      const goals = getStudentGoals(user.id);

      const totalExpenses = data.expenses.reduce(
        (total, expense) =>
          total + (Number(expense.amount) || 0),
        0
      );

      const savings = Math.max(
        0,
        data.monthlyIncome - totalExpenses
      );

      const hasGoals = goals.length > 0;

      const expenseCount = data.expenses.length;

      const active =
        expenseCount > 0 ||
        data.monthlyIncome > 0 ||
        data.coins > 0 ||
        hasGoals;

      return {
        ...user,
        data,
        goals,
        totalExpenses,
        savings,
        hasGoals,
        active,
      };
    });

    setStudents(enrichedStudents);
  }, []);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  /* =======================================================
     REAL-TIME DATA REFRESH
  ======================================================= */

  useEffect(() => {
    const handleRefresh = () => {
      loadStudents();
    };

    window.addEventListener(
      "spendwise-data-updated",
      handleRefresh
    );

    window.addEventListener(
      "spendwise-goals-updated",
      handleRefresh
    );

    window.addEventListener(
      "spendwise-admin-users-updated",
      handleRefresh
    );

    window.addEventListener("storage", handleRefresh);

    return () => {
      window.removeEventListener(
        "spendwise-data-updated",
        handleRefresh
      );

      window.removeEventListener(
        "spendwise-goals-updated",
        handleRefresh
      );

      window.removeEventListener(
        "spendwise-admin-users-updated",
        handleRefresh
      );

      window.removeEventListener("storage", handleRefresh);
    };
  }, [loadStudents]);

  /* =======================================================
     REFRESH BUTTON
  ======================================================= */

  const handleRefresh = () => {
    setRefreshing(true);

    loadStudents();

    setTimeout(() => {
      setRefreshing(false);
    }, 600);
  };

  /* =======================================================
     FILTER + SEARCH + SORT
  ======================================================= */

  const filteredStudents = useMemo(() => {
    let result = [...students];

    /* SEARCH */
    if (search.trim()) {
      const query = search.trim().toLowerCase();

      result = result.filter((student) => {
        return (
          String(student.name || "")
            .toLowerCase()
            .includes(query) ||
          String(student.email || "")
            .toLowerCase()
            .includes(query) ||
          String(student.id || "")
            .toLowerCase()
            .includes(query)
        );
      });
    }

    /* FILTER */
    if (filter === "active") {
      result = result.filter(
        (student) => student.active
      );
    }

    if (filter === "savers") {
      result = result.filter(
        (student) =>
          student.savings > 0 &&
          student.savings >= student.totalExpenses * 0.5
      );
    }

    if (filter === "goals") {
      result = result.filter(
        (student) => student.hasGoals
      );
    }

    if (filter === "high-spenders") {
      result = result.filter(
        (student) => student.totalExpenses >= 5000
      );
    }

    /* SORT */
    result.sort((a, b) => {
      if (sortBy === "name") {
        return String(a.name || "").localeCompare(
          String(b.name || "")
        );
      }

      if (sortBy === "income") {
        return (
          b.data.monthlyIncome -
          a.data.monthlyIncome
        );
      }

      if (sortBy === "expenses") {
        return b.totalExpenses - a.totalExpenses;
      }

      if (sortBy === "savings") {
        return b.savings - a.savings;
      }

      if (sortBy === "coins") {
        return b.data.coins - a.data.coins;
      }

      if (sortBy === "streak") {
        return b.data.streak - a.data.streak;
      }

      return 0;
    });

    return result;
  }, [students, search, filter, sortBy]);

  /* =======================================================
     SUMMARY STATS
  ======================================================= */

  const stats = useMemo(() => {
    const totalStudents = students.length;

    const activeStudents = students.filter(
      (student) => student.active
    ).length;

    const goalStudents = students.filter(
      (student) => student.hasGoals
    ).length;

    const totalSpending = students.reduce(
      (total, student) =>
        total + student.totalExpenses,
      0
    );

    const totalIncome = students.reduce(
      (total, student) =>
        total + student.data.monthlyIncome,
      0
    );

    const totalSavings = students.reduce(
      (total, student) =>
        total + student.savings,
      0
    );

    return {
      totalStudents,
      activeStudents,
      goalStudents,
      totalSpending,
      totalIncome,
      totalSavings,
    };
  }, [students]);

  /* =======================================================
     DELETE STUDENT
  ======================================================= */

  const openDeleteModal = (student) => {
    setStudentToDelete(student);
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setStudentToDelete(null);
  };

  const deleteStudent = () => {
    if (!studentToDelete?.id) {
      return;
    }

    try {
      const users = getUsers();

      const updatedUsers = users.filter(
        (user) => user.id !== studentToDelete.id
      );

      localStorage.setItem(
        USERS_KEY,
        JSON.stringify(updatedUsers)
      );

      localStorage.removeItem(
        `spendwise_data_${studentToDelete.id}`
      );

      localStorage.removeItem(
        `spendwise_goals_${studentToDelete.id}`
      );

      setStudents((previous) =>
        previous.filter(
          (student) =>
            student.id !== studentToDelete.id
        )
      );

      window.dispatchEvent(
        new CustomEvent(
          "spendwise-admin-users-updated"
        )
      );

      closeDeleteModal();
    } catch (error) {
      console.error("Failed to delete student:", error);
    }
  };

  /* =======================================================
     FORMAT MONEY
  ======================================================= */

  const formatMoney = (amount) => {
    return `₹${Number(amount || 0).toLocaleString(
      "en-IN"
    )}`;
  };

  /* =======================================================
     FORMAT DATE
  ======================================================= */

  const formatDate = (date) => {
    if (!date) {
      return "Not available";
    }

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not available";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  /* =======================================================
     VIEW STUDENT DETAILS
  ======================================================= */

  const handleViewStudent = (student) => {
    navigate(`/admin/students/${student.id}`);
  };

  /* =======================================================
     STUDENT AVATAR LETTER
  ======================================================= */

  const getInitial = (name) => {
    return (
      String(name || "S")
        .trim()
        .charAt(0)
        .toUpperCase() || "S"
    );
  };

  return (
    <div className="space-y-6">

      {/* ===================================================
          PAGE HEADER
      =================================================== */}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center"
      >
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#7AACEB]">
            <FaUsers />
            Student Management
          </div>

          <h1 className="text-2xl font-extrabold text-[#243B5A] sm:text-3xl">
            Students
          </h1>

          <p className="mt-1 text-sm text-[#94A3B8]">
            Manage and monitor all SpendWise student
            accounts.
          </p>
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={handleRefresh}
          className="flex w-fit items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-[#4773A9] shadow-sm ring-1 ring-[#E8EEF5] transition hover:shadow-md"
        >
          <FaSyncAlt
            className={
              refreshing ? "animate-spin" : ""
            }
          />
          Refresh
        </motion.button>
      </motion.div>

      {/* ===================================================
          STATS
      =================================================== */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {/* Students */}
        <StatCard
          icon={<FaUsers />}
          title="Total Students"
          value={stats.totalStudents}
          subtitle="Registered accounts"
          iconBg="bg-[#E8F5FF]"
          iconColor="text-[#4773A9]"
        />

        {/* Active */}
        <StatCard
          icon={<FaUserCheck />}
          title="Active Students"
          value={stats.activeStudents}
          subtitle="Using SpendWise"
          iconBg="bg-[#E7FFF7]"
          iconColor="text-emerald-500"
        />

        {/* Goals */}
        <StatCard
          icon={<FaBullseye />}
          title="Goal Users"
          value={stats.goalStudents}
          subtitle="Students with goals"
          iconBg="bg-[#FFF0F5]"
          iconColor="text-[#EF99B4]"
        />

        {/* Spending */}
        <StatCard
          icon={<FaMoneyBillWave />}
          title="Total Spending"
          value={formatMoney(stats.totalSpending)}
          subtitle="Across all students"
          iconBg="bg-[#FFF7E8]"
          iconColor="text-amber-500"
        />
      </div>

      {/* ===================================================
          SEARCH + FILTERS
      =================================================== */}

      <div className="rounded-3xl border border-[#E8EEF5] bg-white p-4 shadow-sm sm:p-5">

        <div className="flex flex-col gap-4 xl:flex-row xl:items-center">

          {/* Search */}
          <div className="relative flex-1">
            <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-[#A8B4C3]" />

            <input
              type="text"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search by name, email or student ID..."
              className="w-full rounded-2xl border border-[#E5EAF2] bg-[#FAFCFE] py-3.5 pl-11 pr-4 text-sm text-[#243B5A] outline-none transition placeholder:text-[#A8B4C3] focus:border-[#7AACEB] focus:ring-4 focus:ring-[#7AACEB]/10"
            />
          </div>

          {/* Filter */}
          <div className="flex items-center gap-2">
            <FaFilter className="text-[#94A3B8]" />

            <select
              value={filter}
              onChange={(event) =>
                setFilter(event.target.value)
              }
              className="rounded-2xl border border-[#E5EAF2] bg-[#FAFCFE] px-4 py-3 text-sm font-semibold text-[#4773A9] outline-none focus:border-[#7AACEB]"
            >
              <option value="all">All Students</option>
              <option value="active">Active</option>
              <option value="savers">Strong Savers</option>
              <option value="goals">With Goals</option>
              <option value="high-spenders">
                High Spenders
              </option>
            </select>
          </div>

          {/* Sort */}
          <div className="flex items-center gap-2">
            <FaSortAmountDown className="text-[#94A3B8]" />

            <select
              value={sortBy}
              onChange={(event) =>
                setSortBy(event.target.value)
              }
              className="rounded-2xl border border-[#E5EAF2] bg-[#FAFCFE] px-4 py-3 text-sm font-semibold text-[#4773A9] outline-none focus:border-[#7AACEB]"
            >
              <option value="name">Name</option>
              <option value="income">Income</option>
              <option value="expenses">Expenses</option>
              <option value="savings">Savings</option>
              <option value="coins">Coins</option>
              <option value="streak">Streak</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <FilterBadge
            label={`${filteredStudents.length} shown`}
          />

          {search && (
            <FilterBadge
              label={`Search: "${search}"`}
              removable
              onRemove={() => setSearch("")}
            />
          )}

          {filter !== "all" && (
            <FilterBadge
              label={`Filter: ${filter}`}
              removable
              onRemove={() => setFilter("all")}
            />
          )}
        </div>
      </div>

      {/* ===================================================
          DESKTOP TABLE
      =================================================== */}

      <div className="hidden overflow-hidden rounded-3xl border border-[#E8EEF5] bg-white shadow-sm lg:block">

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px]">

            <thead>
              <tr className="border-b border-[#E8EEF5] bg-[#FAFCFE]">
                <th className="px-6 py-4 text-left text-xs font-extrabold uppercase tracking-wider text-[#94A3B8]">
                  Student
                </th>

                <th className="px-6 py-4 text-left text-xs font-extrabold uppercase tracking-wider text-[#94A3B8]">
                  Income
                </th>

                <th className="px-6 py-4 text-left text-xs font-extrabold uppercase tracking-wider text-[#94A3B8]">
                  Expenses
                </th>

                <th className="px-6 py-4 text-left text-xs font-extrabold uppercase tracking-wider text-[#94A3B8]">
                  Savings
                </th>

                <th className="px-6 py-4 text-left text-xs font-extrabold uppercase tracking-wider text-[#94A3B8]">
                  Goals
                </th>

                <th className="px-6 py-4 text-left text-xs font-extrabold uppercase tracking-wider text-[#94A3B8]">
                  Activity
                </th>

                <th className="px-6 py-4 text-right text-xs font-extrabold uppercase tracking-wider text-[#94A3B8]">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {filteredStudents.length === 0 ? (
                <EmptyState />
              ) : (
                filteredStudents.map((student) => (
                  <StudentRow
                    key={student.id}
                    student={student}
                    formatMoney={formatMoney}
                    formatDate={formatDate}
                    getInitial={getInitial}
                    onView={handleViewStudent}
                    onDelete={openDeleteModal}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ===================================================
          MOBILE CARDS
      =================================================== */}

      <div className="space-y-4 lg:hidden">
        {filteredStudents.length === 0 ? (
          <EmptyStateCard />
        ) : (
          filteredStudents.map((student) => (
            <MobileStudentCard
              key={student.id}
              student={student}
              formatMoney={formatMoney}
              formatDate={formatDate}
              getInitial={getInitial}
              onView={handleViewStudent}
              onDelete={openDeleteModal}
            />
          ))
        )}
      </div>

      {/* ===================================================
          QUICK OVERVIEW
      =================================================== */}

      {students.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

          <OverviewCard
            icon={<FaWallet />}
            title="Total Income"
            value={formatMoney(stats.totalIncome)}
            description="Combined monthly income"
          />

          <OverviewCard
            icon={<FaPiggyBank />}
            title="Total Savings"
            value={formatMoney(stats.totalSavings)}
            description="Estimated current savings"
          />

          <OverviewCard
            icon={<FaChartLine />}
            title="Average Spending"
            value={formatMoney(
              stats.totalStudents
                ? stats.totalSpending /
                    stats.totalStudents
                : 0
            )}
            description="Average per student"
          />
        </div>
      )}

      {/* ===================================================
          VIEW MODAL
      =================================================== */}

      <AnimatePresence>
        {selectedStudent && (
          <StudentPreviewModal
            student={selectedStudent}
            onClose={() =>
              setSelectedStudent(null)
            }
            formatMoney={formatMoney}
            formatDate={formatDate}
            getInitial={getInitial}
            onViewDetails={() =>
              handleViewStudent(selectedStudent)
            }
          />
        )}
      </AnimatePresence>

      {/* ===================================================
          DELETE MODAL
      =================================================== */}

      <AnimatePresence>
        {showDeleteModal &&
          studentToDelete && (
            <DeleteModal
              student={studentToDelete}
              onCancel={closeDeleteModal}
              onConfirm={deleteStudent}
            />
          )}
      </AnimatePresence>
    </div>
  );
};

/* =========================================================
   STAT CARD
========================================================= */

const StatCard = ({
  icon,
  title,
  value,
  subtitle,
  iconBg,
  iconColor,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -3 }}
      className="rounded-3xl border border-[#E8EEF5] bg-white p-5 shadow-sm"
    >
      <div className="flex items-center justify-between">
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-2xl ${iconBg} ${iconColor}`}
        >
          {icon}
        </div>

        <FaChartLine className="text-[#DCE5EF]" />
      </div>

      <p className="mt-5 text-sm font-semibold text-[#94A3B8]">
        {title}
      </p>

      <h3 className="mt-1 text-2xl font-extrabold text-[#243B5A]">
        {value}
      </h3>

      <p className="mt-1 text-xs text-[#A8B4C3]">
        {subtitle}
      </p>
    </motion.div>
  );
};

/* =========================================================
   FILTER BADGE
========================================================= */

const FilterBadge = ({
  label,
  removable,
  onRemove,
}) => {
  return (
    <div className="flex items-center gap-2 rounded-full bg-[#F3F8FD] px-3 py-1.5 text-xs font-semibold text-[#4773A9]">
      <span>{label}</span>

      {removable && (
        <button
          type="button"
          onClick={onRemove}
          className="transition hover:text-[#EF99B4]"
          aria-label="Remove filter"
        >
          <FaTimes />
        </button>
      )}
    </div>
  );
};

/* =========================================================
   STUDENT ROW
========================================================= */

const StudentRow = ({
  student,
  formatMoney,
  formatDate,
  getInitial,
  onView,
  onDelete,
}) => {
  return (
    <motion.tr
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="border-b border-[#EEF2F7] transition hover:bg-[#FBFDFF]"
    >
      <td className="px-6 py-5">
        <div className="flex items-center gap-3">
          <StudentAvatar
            name={student.name}
            getInitial={getInitial}
          />

          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-[#243B5A]">
              {student.name || "Unnamed Student"}
            </p>

            <p className="truncate text-xs text-[#94A3B8]">
              {student.email || "No email"}
            </p>

            <p className="mt-1 text-[10px] text-[#B0BBC8]">
              Joined {formatDate(
                student.createdAt ||
                  student.created_at
              )}
            </p>
          </div>
        </div>
      </td>

      <td className="px-6 py-5">
        <p className="text-sm font-bold text-[#243B5A]">
          {formatMoney(student.data.monthlyIncome)}
        </p>
      </td>

      <td className="px-6 py-5">
        <p className="text-sm font-bold text-[#243B5A]">
          {formatMoney(student.totalExpenses)}
        </p>

        <p className="text-xs text-[#94A3B8]">
          {student.data.expenses.length} entries
        </p>
      </td>

      <td className="px-6 py-5">
        <p className="text-sm font-bold text-emerald-600">
          {formatMoney(student.savings)}
        </p>
      </td>

      <td className="px-6 py-5">
        {student.goals.length > 0 ? (
          <span className="rounded-full bg-[#FFF0F5] px-3 py-1 text-xs font-bold text-[#D96D8F]">
            {student.goals.length} goal
            {student.goals.length > 1 ? "s" : ""}
          </span>
        ) : (
          <span className="text-xs font-semibold text-[#A8B4C3]">
            No goals
          </span>
        )}
      </td>

      <td className="px-6 py-5">
        <div className="space-y-1">
          <p className="flex items-center gap-1.5 text-xs font-bold text-[#4773A9]">
            <FaCoins />
            {student.data.coins}
          </p>

          <p className="flex items-center gap-1.5 text-xs font-semibold text-orange-500">
            <FaFire />
            {student.data.streak} days
          </p>
        </div>
      </td>

      <td className="px-6 py-5">
        <div className="flex justify-end gap-2">

          <button
            type="button"
            onClick={() => onView(student)}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5FF] text-[#4773A9] transition hover:bg-[#D9EEFF]"
            title="View student details"
          >
            <FaEye />
          </button>

          <button
            type="button"
            onClick={() => onDelete(student)}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-400 transition hover:bg-red-100"
            title="Delete student"
          >
            <FaTrash />
          </button>
        </div>
      </td>
    </motion.tr>
  );
};

/* =========================================================
   MOBILE CARD
========================================================= */

const MobileStudentCard = ({
  student,
  formatMoney,
  formatDate,
  getInitial,
  onView,
  onDelete,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-3xl border border-[#E8EEF5] bg-white p-5 shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <StudentAvatar
            name={student.name}
            getInitial={getInitial}
          />

          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-[#243B5A]">
              {student.name || "Unnamed Student"}
            </p>

            <p className="truncate text-xs text-[#94A3B8]">
              {student.email || "No email"}
            </p>
          </div>
        </div>

        <div
          className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
            student.active
              ? "bg-emerald-50 text-emerald-600"
              : "bg-gray-100 text-gray-500"
          }`}
        >
          {student.active ? "Active" : "Inactive"}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <MiniInfo
          label="Income"
          value={formatMoney(
            student.data.monthlyIncome
          )}
        />

        <MiniInfo
          label="Expenses"
          value={formatMoney(
            student.totalExpenses
          )}
        />

        <MiniInfo
          label="Savings"
          value={formatMoney(student.savings)}
        />

        <MiniInfo
          label="Goals"
          value={student.goals.length}
        />
      </div>

      <div className="mt-4 flex items-center justify-between rounded-2xl bg-[#FAFCFE] p-3">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#4773A9]">
          <FaCoins />
          {student.data.coins} coins
        </div>

        <div className="flex items-center gap-1.5 text-xs font-bold text-orange-500">
          <FaFire />
          {student.data.streak} day streak
        </div>
      </div>

      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={() => onView(student)}
          className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#4773A9] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#3E6595]"
        >
          <FaEye />
          View Details
        </button>

        <button
          type="button"
          onClick={() => onDelete(student)}
          className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-400 transition hover:bg-red-100"
          aria-label="Delete student"
        >
          <FaTrash />
        </button>
      </div>
    </motion.div>
  );
};

/* =========================================================
   STUDENT AVATAR
========================================================= */

const StudentAvatar = ({ name, getInitial }) => {
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#C6EBFD] to-[#E0FFFA] text-sm font-extrabold text-[#4773A9]">
      {getInitial(name)}
    </div>
  );
};

/* =========================================================
   MINI INFO
========================================================= */

const MiniInfo = ({ label, value }) => {
  return (
    <div className="rounded-2xl bg-[#FAFCFE] p-3">
      <p className="text-[10px] font-bold uppercase tracking-wider text-[#A8B4C3]">
        {label}
      </p>

      <p className="mt-1 text-sm font-extrabold text-[#243B5A]">
        {value}
      </p>
    </div>
  );
};

/* =========================================================
   OVERVIEW CARD
========================================================= */

const OverviewCard = ({
  icon,
  title,
  value,
  description,
}) => {
  return (
    <div className="flex items-center gap-4 rounded-3xl border border-[#E8EEF5] bg-white p-5 shadow-sm">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E8F5FF] text-[#4773A9]">
        {icon}
      </div>

      <div className="min-w-0">
        <p className="text-xs font-semibold text-[#94A3B8]">
          {title}
        </p>

        <p className="mt-1 truncate text-lg font-extrabold text-[#243B5A]">
          {value}
        </p>

        <p className="mt-1 text-[10px] text-[#A8B4C3]">
          {description}
        </p>
      </div>
    </div>
  );
};

/* =========================================================
   EMPTY STATE
========================================================= */

const EmptyState = () => {
  return (
    <tr>
      <td
        colSpan="7"
        className="px-6 py-16 text-center"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F3F8FD] text-xl text-[#7AACEB]">
          <FaUsers />
        </div>

        <p className="mt-4 text-sm font-bold text-[#243B5A]">
          No students found
        </p>

        <p className="mt-1 text-xs text-[#94A3B8]">
          Try changing your search or filter.
        </p>
      </td>
    </tr>
  );
};

const EmptyStateCard = () => {
  return (
    <div className="rounded-3xl border border-[#E8EEF5] bg-white p-10 text-center shadow-sm">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F3F8FD] text-xl text-[#7AACEB]">
        <FaUsers />
      </div>

      <p className="mt-4 text-sm font-bold text-[#243B5A]">
        No students found
      </p>

      <p className="mt-1 text-xs text-[#94A3B8]">
        Try changing your search or filter.
      </p>
    </div>
  );
};

/* =========================================================
   STUDENT PREVIEW MODAL
========================================================= */

const StudentPreviewModal = ({
  student,
  onClose,
  formatMoney,
  formatDate,
  getInitial,
  onViewDetails,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#14243D]/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        onClick={(event) =>
          event.stopPropagation()
        }
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl"
      >

        <div className="flex items-center justify-between border-b border-[#E8EEF5] p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <StudentAvatar
              name={student.name}
              getInitial={getInitial}
            />

            <div>
              <h2 className="text-lg font-extrabold text-[#243B5A]">
                {student.name || "Student"}
              </h2>

              <p className="text-xs text-[#94A3B8]">
                Quick Student Overview
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5F8FB] text-[#64748B] transition hover:bg-[#E8F5FF]"
          >
            <FaTimes />
          </button>
        </div>

        <div className="space-y-5 p-5 sm:p-6">

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <PreviewStat
              icon={<FaWallet />}
              label="Income"
              value={formatMoney(
                student.data.monthlyIncome
              )}
            />

            <PreviewStat
              icon={<FaMoneyBillWave />}
              label="Expenses"
              value={formatMoney(
                student.totalExpenses
              )}
            />

            <PreviewStat
              icon={<FaPiggyBank />}
              label="Savings"
              value={formatMoney(
                student.savings
              )}
            />

            <PreviewStat
              icon={<FaCoins />}
              label="Coins"
              value={student.data.coins}
            />
          </div>

          <div className="rounded-2xl bg-[#FAFCFE] p-4">
            <div className="space-y-3 text-sm">
              <InfoLine
                icon={<FaEnvelope />}
                label="Email"
                value={student.email || "Not available"}
              />

              <InfoLine
                icon={<FaIdCard />}
                label="Student ID"
                value={student.id || "Not available"}
              />

              <InfoLine
                icon={<FaCalendarAlt />}
                label="Joined"
                value={formatDate(
                  student.createdAt ||
                    student.created_at
                )}
              />

              <InfoLine
                icon={<FaFire />}
                label="Streak"
                value={`${student.data.streak} days`}
              />

              <InfoLine
                icon={<FaBullseye />}
                label="Goals"
                value={student.goals.length}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onViewDetails}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#4773A9] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#3E6595]"
          >
            <FaEye />
            Open Full Student Details
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

/* =========================================================
   PREVIEW STAT
========================================================= */

const PreviewStat = ({
  icon,
  label,
  value,
}) => {
  return (
    <div className="rounded-2xl border border-[#E8EEF5] bg-white p-3">
      <div className="text-xs text-[#7AACEB]">
        {icon}
      </div>

      <p className="mt-2 text-[10px] font-bold uppercase tracking-wide text-[#A8B4C3]">
        {label}
      </p>

      <p className="mt-1 truncate text-sm font-extrabold text-[#243B5A]">
        {value}
      </p>
    </div>
  );
};

/* =========================================================
   INFO LINE
========================================================= */

const InfoLine = ({
  icon,
  label,
  value,
}) => {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-xs text-[#7AACEB]">
        {icon}
      </div>

      <span className="w-20 shrink-0 text-xs font-semibold text-[#94A3B8]">
        {label}
      </span>

      <span className="min-w-0 truncate text-xs font-bold text-[#243B5A]">
        {value}
      </span>
    </div>
  );
};

/* =========================================================
   DELETE MODAL
========================================================= */

const DeleteModal = ({
  student,
  onCancel,
  onConfirm,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[110] flex items-center justify-center bg-[#14243D]/60 p-4 backdrop-blur-sm"
      onClick={onCancel}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        onClick={(event) =>
          event.stopPropagation()
        }
        className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-xl text-red-400">
          <FaExclamationTriangle />
        </div>

        <h2 className="mt-5 text-xl font-extrabold text-[#243B5A]">
          Delete Student?
        </h2>

        <p className="mt-2 text-sm leading-6 text-[#64748B]">
          You are about to permanently delete{" "}
          <strong>
            {student.name || "this student"}
          </strong>
          . Their account, financial data and goals
          will be removed from this browser.
        </p>

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-2xl border border-[#E5EAF2] px-4 py-3 text-sm font-bold text-[#64748B] transition hover:bg-[#F8FAFC]"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 rounded-2xl bg-red-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-red-600"
          >
            Delete Student
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default Students;