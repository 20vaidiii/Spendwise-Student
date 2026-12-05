
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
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
  FaExclamationTriangle,
  FaSyncAlt,
} from "react-icons/fa";

const API_URL = "/api";
const ADMIN_TOKEN_KEY = "spendwise_admin_token";

// ==========================================
// HELPERS
// ==========================================

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const safeString = (value) => {
  if (value === null || value === undefined) return "";
  return String(value);
};

const normalizeText = (value) =>
  safeString(value).trim().toLowerCase();

const formatMoney = (amount) =>
  `₹${toNumber(amount).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

const formatDate = (date) => {
  if (!date) return "Not available";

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

const getInitial = (name) =>
  safeString(name).trim().charAt(0).toUpperCase() || "S";

// ==========================================
// NORMALIZE STUDENT DATA
// ==========================================

const normalizeStudent = (student) => {
  const financialData =
    student.financialData ||
    student.data ||
    student.finances ||
    {};

  const expenses = Array.isArray(student.expenses)
    ? student.expenses
    : Array.isArray(financialData.expenses)
      ? financialData.expenses
      : [];

  const monthlyIncome = toNumber(
    financialData.monthlyIncome ??
    student.monthlyIncome ??
    student.income
  );

  const totalExpenses =
    student.totalExpenses !== undefined &&
    student.totalExpenses !== null
      ? toNumber(student.totalExpenses)
      : expenses.reduce(
          (total, expense) =>
            total + toNumber(expense.amount),
          0
        );

  const savings =
    student.currentSavings !== undefined &&
    student.currentSavings !== null
      ? toNumber(student.currentSavings)
      : student.savings !== undefined &&
          student.savings !== null
        ? toNumber(student.savings)
        : financialData.currentSavings !== undefined
          ? toNumber(financialData.currentSavings)
          : Math.max(monthlyIncome - totalExpenses, 0);

  const coins = toNumber(
    financialData.coins ?? student.coins
  );

  const streak = toNumber(
    financialData.streak ?? student.streak
  );

  const explicitActive =
    typeof student.isActive === "boolean"
      ? student.isActive
      : typeof student.active === "boolean"
        ? student.active
        : null;

  const active =
    explicitActive !== null
      ? explicitActive
      : (
          expenses.length > 0 ||
          monthlyIncome > 0 ||
          coins > 0 ||
          streak > 0
        );

  // GET GOALS FROM BACKEND

  const goalsAvailable =
    Array.isArray(student.goals) ||
    Array.isArray(financialData.goals);

  const goals = Array.isArray(student.goals)
    ? student.goals
    : Array.isArray(financialData.goals)
      ? financialData.goals
      : [];

  return {
    id: safeString(
      student.id ||
      student._id ||
      student.userId
    ),

    name: safeString(student.name || student.fullName)
      .trim() || "Unnamed Student",

    email: safeString(student.email).trim(),

    // STUDENT PROFILE IMAGE
    profileImage: safeString(student.profileImage).trim(),

    phone: safeString(
      student.phone ||
      student.mobile ||
      student.phoneNumber
    ),

    createdAt: student.createdAt || student.joinedAt || null,

    active,

    data: {
      monthlyIncome,
      expenses,
      savingsGoal: toNumber(
        financialData.savingsGoal ??
        student.savingsGoal
      ),
      coins,
      streak,

      badges: Array.isArray(financialData.badges)
        ? financialData.badges
        : [],

      completedChallenges: Array.isArray(
        financialData.completedChallenges
      )
        ? financialData.completedChallenges
        : [],
    },

    expenses,
    totalExpenses,
    savings,

    goalsAvailable,
    goals,
    hasGoals: goals.length > 0,
  };
};

// ==========================================
// MAIN STUDENTS COMPONENT
// ==========================================

const Students = () => {
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sortBy, setSortBy] = useState("name");

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");

  // ==========================================
  // ADMIN API REQUEST
  // ==========================================

  const adminRequest = useCallback(async (endpoint, options = {}) => {
    const token = sessionStorage.getItem(ADMIN_TOKEN_KEY);

    if (!token) {
      throw new Error("Admin session expired. Please login again.");
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,

      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401 || response.status === 403) {
      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
      sessionStorage.removeItem("spendwise_admin_current_user");

      throw new Error("Admin session expired. Please login again.");
    }

    if (!response.ok || data.success === false) {
      throw new Error(
        data.message ||
        `Request failed with status ${response.status}`
      );
    }

    return data;
  }, []);

  // ==========================================
  // LOAD STUDENTS
  // ==========================================

  const loadStudents = useCallback(async (showLoader = false) => {
    if (showLoader) {
      setLoading(true);
    }

    setError("");

    try {
      const response = await adminRequest("/admin/students");

      const studentList =
        response.students ||
        response.data?.students ||
        response.data ||
        [];

      if (!Array.isArray(studentList)) {
        throw new Error(
          "Invalid students response from server."
        );
      }

      const normalizedStudents = studentList
        .map(normalizeStudent)
        .filter((student) => student.id);

      setStudents(normalizedStudents);
    } catch (err) {
      console.error("Load Students Error:", err);

      setError(
        err.message || "Failed to load students."
      );

      if (
        err.message?.toLowerCase().includes("session expired")
      ) {
        navigate("/admin/login", { replace: true });
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [adminRequest, navigate]);

  useEffect(() => {
    loadStudents(true);
  }, [loadStudents]);

  // ==========================================
  // REFRESH
  // ==========================================

  const handleRefresh = async () => {
    if (refreshing) return;

    setRefreshing(true);
    await loadStudents(false);
  };

  // ==========================================
  // CLEAR SEARCH AND FILTERS
  // ==========================================

  const clearFilters = () => {
    setSearch("");
    setFilter("all");
    setSortBy("name");
  };

  // ==========================================
  // SEARCH + FILTER + SORT
  // ==========================================

  const filteredStudents = useMemo(() => {
    let result = [...students];

    // SEARCH

    const query = normalizeText(search);

    if (query) {
      result = result.filter((student) => {
        const searchableValues = [
          student.name,
          student.email,
          student.id,
          student.phone,
        ];

        return searchableValues.some((value) =>
          normalizeText(value).includes(query)
        );
      });
    }

    // FILTER

    switch (filter) {
      case "active":
        result = result.filter(
          (student) => student.active === true
        );
        break;

      case "inactive":
        result = result.filter(
          (student) => student.active === false
        );
        break;

      case "savers":
        result = result.filter(
          (student) =>
            student.savings > 0 &&
            student.savings >= student.totalExpenses * 0.5
        );
        break;

      case "high-spenders":
        result = result.filter(
          (student) => student.totalExpenses >= 5000
        );
        break;

      default:
        break;
    }

    // SORT

    result.sort((a, b) => {
      switch (sortBy) {
        case "name":
          return a.name.localeCompare(b.name);

        case "income":
          return b.data.monthlyIncome - a.data.monthlyIncome;

        case "expenses":
          return b.totalExpenses - a.totalExpenses;

        case "savings":
          return b.savings - a.savings;

        case "coins":
          return b.data.coins - a.data.coins;

        case "streak":
          return b.data.streak - a.data.streak;

        case "newest":
          return (
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime()
          );

        case "oldest":
          return (
            new Date(a.createdAt || 0).getTime() -
            new Date(b.createdAt || 0).getTime()
          );

        default:
          return 0;
      }
    });

    return result;
  }, [students, search, filter, sortBy]);

  // ==========================================
  // SUMMARY STATS
  // ==========================================

  const stats = useMemo(() => ({
    totalStudents: students.length,

    activeStudents: students.filter(
      (student) => student.active
    ).length,

    totalSpending: students.reduce(
      (total, student) =>
        total + student.totalExpenses,
      0
    ),

    totalIncome: students.reduce(
      (total, student) =>
        total + student.data.monthlyIncome,
      0
    ),

    totalSavings: students.reduce(
      (total, student) =>
        total + student.savings,
      0
    ),

    totalExpenseRecords: students.reduce(
      (total, student) =>
        total + student.expenses.length,
      0
    ),
  }), [students]);

  // ==========================================
  // DELETE STUDENT
  // ==========================================

  const openDeleteModal = (student) => {
    setStudentToDelete(student);
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    if (deleting) return;

    setShowDeleteModal(false);
    setStudentToDelete(null);
  };

  const deleteStudent = async () => {
    if (!studentToDelete?.id || deleting) return;

    setDeleting(true);
    setError("");

    try {
      await adminRequest(
        `/admin/students/${encodeURIComponent(studentToDelete.id)}`,
        { method: "DELETE" }
      );

      setStudents((previous) =>
        previous.filter(
          (student) => student.id !== studentToDelete.id
        )
      );

      setShowDeleteModal(false);
      setStudentToDelete(null);
    } catch (err) {
      console.error("Delete Student Error:", err);

      setError(
        err.message || "Failed to delete student."
      );

      if (
        err.message?.toLowerCase().includes("session expired")
      ) {
        navigate("/admin/login", { replace: true });
      }
    } finally {
      setDeleting(false);
    }
  };

  // ==========================================
  // VIEW STUDENT
  // ==========================================

  const handleViewStudent = (student) => {
    navigate(
      `/admin/students/${encodeURIComponent(student.id)}`
    );
  };

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (loading) {
    return (
      <div className="flex min-h-[55vh] flex-col items-center justify-center gap-4">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#DCEBFA] border-t-[#4773A9]" />

        <p className="text-sm font-semibold text-[#64748B]">
          Loading students from MongoDB...
        </p>
      </div>
    );
  }

  // ==========================================
  // MAIN UI
  // ==========================================

  return (
    <div className="space-y-6">

      {/* HEADER */}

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
            Manage and monitor all SpendWise student accounts.
          </p>
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex w-fit items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-[#4773A9] shadow-sm ring-1 ring-[#E8EEF5] transition hover:shadow-md disabled:opacity-60"
        >
          <FaSyncAlt className={refreshing ? "animate-spin" : ""} />
          {refreshing ? "Refreshing..." : "Refresh"}
        </motion.button>
      </motion.div>

      {/* ERROR */}

      {error && (
        <div className="flex items-start justify-between gap-3 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-600">
          <div className="flex items-start gap-3">
            <FaExclamationTriangle className="mt-0.5 shrink-0" />

            <div>
              <p className="font-bold">Something went wrong</p>
              <p className="mt-1">{error}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setError("")}
            className="shrink-0"
            aria-label="Close error"
          >
            <FaTimes />
          </button>
        </div>
      )}

      {/* STATS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<FaUsers />}
          title="Total Students"
          value={stats.totalStudents}
          subtitle="Registered accounts"
          iconBg="bg-[#E8F5FF]"
          iconColor="text-[#4773A9]"
        />

        <StatCard
          icon={<FaUserCheck />}
          title="Active Students"
          value={stats.activeStudents}
          subtitle="With recorded activity"
          iconBg="bg-[#E7FFF7]"
          iconColor="text-emerald-500"
        />

        <StatCard
          icon={<FaBullseye />}
          title="Expense Records"
          value={stats.totalExpenseRecords}
          subtitle="Saved in MongoDB"
          iconBg="bg-[#FFF0F5]"
          iconColor="text-[#EF99B4]"
        />

        <StatCard
          icon={<FaMoneyBillWave />}
          title="Total Spending"
          value={formatMoney(stats.totalSpending)}
          subtitle="Across all students"
          iconBg="bg-[#FFF7E8]"
          iconColor="text-amber-500"
        />
      </div>

      {/* SEARCH AND FILTERS */}

      <div className="rounded-3xl border border-[#E8EEF5] bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center">

          {/* SEARCH */}

          <div className="relative flex-1">
            <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-[#A8B4C3]" />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, email, phone or student ID..."
              autoComplete="off"
              className="w-full rounded-2xl border border-[#E5EAF2] bg-[#FAFCFE] py-3.5 pl-11 pr-11 text-sm text-[#243B5A] outline-none transition placeholder:text-[#A8B4C3] focus:border-[#7AACEB] focus:ring-4 focus:ring-[#7AACEB]/10"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#EF99B4]"
                aria-label="Clear search"
              >
                <FaTimes />
              </button>
            )}
          </div>

          {/* FILTER */}

          <div className="flex items-center gap-2">
            <FaFilter className="shrink-0 text-[#94A3B8]" />

            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              className="w-full rounded-2xl border border-[#E5EAF2] bg-[#FAFCFE] px-4 py-3 text-sm font-semibold text-[#4773A9] outline-none focus:border-[#7AACEB]"
            >
              <option value="all">All Students</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="savers">Strong Savers</option>
              <option value="high-spenders">High Spenders</option>
            </select>
          </div>

          {/* SORT */}

          <div className="flex items-center gap-2">
            <FaSortAmountDown className="shrink-0 text-[#94A3B8]" />

            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              className="w-full rounded-2xl border border-[#E5EAF2] bg-[#FAFCFE] px-4 py-3 text-sm font-semibold text-[#4773A9] outline-none focus:border-[#7AACEB]"
            >
              <option value="name">Name: A to Z</option>
              <option value="income">Highest Income</option>
              <option value="expenses">Highest Expenses</option>
              <option value="savings">Highest Savings</option>
              <option value="coins">Most Coins</option>
              <option value="streak">Longest Streak</option>
              <option value="newest">Newest Students</option>
              <option value="oldest">Oldest Students</option>
            </select>
          </div>
        </div>

        {/* FILTER SUMMARY */}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <FilterBadge
            label={`${filteredStudents.length} of ${students.length} students shown`}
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

          {(search || filter !== "all" || sortBy !== "name") && (
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-full px-3 py-1.5 text-xs font-bold text-[#EF99B4] transition hover:bg-[#FFF0F5]"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* DESKTOP TABLE */}

      <div className="hidden overflow-hidden rounded-3xl border border-[#E8EEF5] bg-white shadow-sm lg:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px]">
            <thead>
              <tr className="border-b border-[#E8EEF5] bg-[#FAFCFE]">
                {[
                  "Student",
                  "Income",
                  "Expenses",
                  "Savings",
                  "Goals",
                  "Activity",
                  "Actions",
                ].map((heading) => (
                  <th
                    key={heading}
                    className={`px-6 py-4 text-xs font-extrabold uppercase tracking-wider text-[#94A3B8] ${
                      heading === "Actions" ? "text-right" : "text-left"
                    }`}
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filteredStudents.length === 0 ? (
                <EmptyState
                  hasSearch={Boolean(search)}
                  onClear={clearFilters}
                />
              ) : (
                filteredStudents.map((student) => (
                  <StudentRow
                    key={student.id}
                    student={student}
                    onView={handleViewStudent}
                    onDelete={openDeleteModal}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MOBILE CARDS */}

      <div className="space-y-4 lg:hidden">
        {filteredStudents.length === 0 ? (
          <EmptyStateCard
            hasSearch={Boolean(search)}
            onClear={clearFilters}
          />
        ) : (
          filteredStudents.map((student) => (
            <MobileStudentCard
              key={student.id}
              student={student}
              onView={handleViewStudent}
              onDelete={openDeleteModal}
            />
          ))
        )}
      </div>

      {/* QUICK OVERVIEW */}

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
                ? stats.totalSpending / stats.totalStudents
                : 0
            )}
            description="Average per student"
          />
        </div>
      )}

      {/* DELETE MODAL */}

      <AnimatePresence>
        {showDeleteModal && studentToDelete && (
          <DeleteModal
            student={studentToDelete}
            onCancel={closeDeleteModal}
            onConfirm={deleteStudent}
            deleting={deleting}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// ==========================================
// STAT CARD
// ==========================================

const StatCard = ({
  icon,
  title,
  value,
  subtitle,
  iconBg,
  iconColor,
}) => (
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

// ==========================================
// FILTER BADGE
// ==========================================

const FilterBadge = ({ label, removable, onRemove }) => (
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

// ==========================================
// STUDENT ROW
// ==========================================

const StudentRow = ({ student, onView, onDelete }) => (
  <motion.tr
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    className="border-b border-[#EEF2F7] transition hover:bg-[#FBFDFF]"
  >
    <td className="px-6 py-5">
      <div className="flex items-center gap-3">

        {/* STUDENT PROFILE IMAGE */}

        <StudentAvatar
          name={student.name}
          image={student.profileImage}
        />

        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-[#243B5A]">
            {student.name}
          </p>

          <p className="truncate text-xs text-[#94A3B8]">
            {student.email || "No email"}
          </p>

          <p className="mt-1 text-[10px] text-[#B0BBC8]">
            Joined {formatDate(student.createdAt)}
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
        {student.expenses.length} entries
      </p>
    </td>

    <td className="px-6 py-5">
      <p className="text-sm font-bold text-emerald-600">
        {formatMoney(student.savings)}
      </p>
    </td>

    {/* GOALS COLUMN */}

    <td className="px-6 py-5">
      <span className="text-xs font-semibold text-[#4773A9]">
        {student.goalsAvailable
          ? `${student.goals.length} ${
              student.goals.length === 1 ? "goal" : "goals"
            }`
          : "Not synced"}
      </span>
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

        <span
          className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
            student.active
              ? "bg-emerald-50 text-emerald-600"
              : "bg-gray-100 text-gray-500"
          }`}
        >
          {student.active ? "Active" : "Inactive"}
        </span>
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

// ==========================================
// MOBILE STUDENT CARD
// ==========================================

const MobileStudentCard = ({ student, onView, onDelete }) => (
  <motion.div
    initial={{ opacity: 0, y: 15 }}
    animate={{ opacity: 1, y: 0 }}
    className="rounded-3xl border border-[#E8EEF5] bg-white p-5 shadow-sm"
  >
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">

        {/* STUDENT PROFILE IMAGE */}

        <StudentAvatar
          name={student.name}
          image={student.profileImage}
        />

        <div className="min-w-0">
          <p className="truncate text-sm font-extrabold text-[#243B5A]">
            {student.name}
          </p>

          <p className="truncate text-xs text-[#94A3B8]">
            {student.email || "No email"}
          </p>

          <p className="mt-1 text-[10px] text-[#B0BBC8]">
            Joined {formatDate(student.createdAt)}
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
        value={formatMoney(student.data.monthlyIncome)}
      />

      <MiniInfo
        label="Expenses"
        value={formatMoney(student.totalExpenses)}
      />

      <MiniInfo
        label="Savings"
        value={formatMoney(student.savings)}
      />

      {/* MOBILE GOALS */}

      <MiniInfo
        label="Goals"
        value={
          student.goalsAvailable
            ? `${student.goals.length} ${
                student.goals.length === 1 ? "goal" : "goals"
              }`
            : "Not synced"
        }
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

// ==========================================
// STUDENT AVATAR WITH PROFILE IMAGE
// ==========================================

const StudentAvatar = ({ name, image }) => (
  <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#C6EBFD] to-[#E0FFFA] text-sm font-extrabold text-[#4773A9]">
    <span>{getInitial(name)}</span>

    {image && (
      <img
        src={image}
        alt={`${name || "Student"} profile`}
        className="absolute inset-0 h-full w-full object-cover"
        onError={(event) => {
          event.currentTarget.style.display = "none";
        }}
      />
    )}
  </div>
);

// ==========================================
// MINI INFO
// ==========================================

const MiniInfo = ({ label, value }) => (
  <div className="rounded-2xl bg-[#FAFCFE] p-3">
    <p className="text-[10px] font-bold uppercase tracking-wider text-[#A8B4C3]">
      {label}
    </p>

    <p className="mt-1 text-sm font-extrabold text-[#243B5A]">
      {value}
    </p>
  </div>
);

// ==========================================
// OVERVIEW CARD
// ==========================================

const OverviewCard = ({ icon, title, value, description }) => (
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

// ==========================================
// EMPTY STATES
// ==========================================

const EmptyState = ({ hasSearch, onClear }) => (
  <tr>
    <td colSpan="7" className="px-6 py-16 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F3F8FD] text-xl text-[#7AACEB]">
        <FaUsers />
      </div>

      <p className="mt-4 text-sm font-bold text-[#243B5A]">
        No students found
      </p>

      <p className="mt-1 text-xs text-[#94A3B8]">
        Try changing your search or filter.
      </p>

      {hasSearch && (
        <button
          type="button"
          onClick={onClear}
          className="mt-4 text-xs font-bold text-[#4773A9] hover:underline"
        >
          Clear search and filters
        </button>
      )}
    </td>
  </tr>
);

const EmptyStateCard = ({ hasSearch, onClear }) => (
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

    {hasSearch && (
      <button
        type="button"
        onClick={onClear}
        className="mt-4 text-xs font-bold text-[#4773A9] hover:underline"
      >
        Clear search and filters
      </button>
    )}
  </div>
);

// ==========================================
// DELETE MODAL
// ==========================================

const DeleteModal = ({
  student,
  onCancel,
  onConfirm,
  deleting,
}) => (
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
      onClick={(event) => event.stopPropagation()}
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
        <strong>{student.name || "this student"}</strong>.
        Their MongoDB account and associated records will be deleted.
        This action cannot be undone.
      </p>

      <div className="mt-6 flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={deleting}
          className="flex-1 rounded-2xl border border-[#E5EAF2] px-4 py-3 text-sm font-bold text-[#64748B] transition hover:bg-[#F8FAFC] disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={onConfirm}
          disabled={deleting}
          className="flex-1 rounded-2xl bg-red-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {deleting ? "Deleting..." : "Delete Student"}
        </button>
      </div>
    </motion.div>
  </motion.div>
);

export default Students;
