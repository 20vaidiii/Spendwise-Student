
import React, {
  useEffect,
  useMemo,
  useState,
  useCallback,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";

import {
  FaSearch,
  FaFilter,
  FaSyncAlt,
  FaSignInAlt,
  FaSignOutAlt,
  FaUserPlus,
  FaWallet,
  FaMoneyBillWave,
  FaBullseye,
  FaTrophy,
  FaFire,
  FaTrash,
  FaCog,
  FaHistory,
  FaClock,
  FaUserGraduate,
  FaArrowRight,
} from "react-icons/fa";

const API_URL = "/api";

const ActivityLogs = () => {
  const navigate = useNavigate();

  const [activities, setActivities] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState("");

  // ==========================================
  // LOAD ACTIVITY LOGS FROM MONGODB
  // ==========================================

  const loadActivities = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = sessionStorage.getItem(
        "spendwise_admin_token"
      );

      if (!token) {
        throw new Error(
          "Admin session not found. Please login again."
        );
      }

      const response = await fetch(
        `${API_URL}/admin/activity-logs`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Failed to load activity logs"
        );
      }

      const logs = Array.isArray(data.activities)
        ? data.activities
        : [];

      const sortedLogs = [...logs].sort(
        (a, b) =>
          new Date(b.createdAt || b.timestamp || 0) -
          new Date(a.createdAt || a.timestamp || 0)
      );

      setActivities(sortedLogs);
    } catch (err) {
      console.error("Activity logs error:", err);
      setError(
        err.message || "Unable to load activity logs"
      );
      setActivities([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // ==========================================
  // INITIAL LOAD
  // ==========================================

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  // ==========================================
  // LIVE ACTIVITY UPDATE
  // ==========================================

  useEffect(() => {
    const handleActivityUpdate = () => {
      loadActivities();
    };

    window.addEventListener(
      "spendwise-activity-updated",
      handleActivityUpdate
    );

    return () => {
      window.removeEventListener(
        "spendwise-activity-updated",
        handleActivityUpdate
      );
    };
  }, [loadActivities]);

  // ==========================================
  // OPEN FULL ACTIVITY DETAILS
  // ==========================================

  const openActivityDetails = (activity) => {
    const recordId = String(
      activity?._id || activity?.id || ""
    );

    // MongoDB ObjectId validation
    if (!/^[a-fA-F0-9]{24}$/.test(recordId)) {
      setError(
        "This activity does not have a valid MongoDB ID. Please refresh the activity logs."
      );
      return;
    }

    const notification = {
      id: `activity-${recordId}`,
      recordId,
      type: "activity",
      title: activity.title || "Activity",
      message: activity.message || "",
      timestamp:
        activity.createdAt || activity.timestamp || null,
      action:
        activity.extra?.action || activity.action || "",
      original: activity,
    };

    navigate(
      `/admin/notifications/${encodeURIComponent(recordId)}`,
      {
        state: {
          notification,
        },
      }
    );
  };

  // ==========================================
  // ACTIVITY ICON
  // ==========================================

  const getActivityIcon = (activity) => {
    const action =
      activity?.extra?.action ||
      activity?.action ||
      "";

    const title = activity?.title?.toLowerCase() || "";
    const type = activity?.type || "";

    if (action === "login" || title.includes("logged in")) {
      return <FaSignInAlt />;
    }

    if (action === "logout" || title.includes("logged out")) {
      return <FaSignOutAlt />;
    }

    if (action === "register" || title.includes("registered")) {
      return <FaUserPlus />;
    }

    if (type === "expense") {
      return <FaMoneyBillWave />;
    }

    if (type === "income") {
      return <FaWallet />;
    }

    if (type === "goal") {
      return <FaBullseye />;
    }

    if (type === "achievement") {
      return title.includes("streak")
        ? <FaFire />
        : <FaTrophy />;
    }

    if (type === "other") {
      return title.includes("deleted")
        ? <FaTrash />
        : <FaCog />;
    }

    return <FaHistory />;
  };

  // ==========================================
  // ICON BACKGROUND
  // ==========================================

  const getIconStyle = (activity) => {
    const type = activity?.type;

    if (type === "auth") {
      return "bg-blue-100 text-blue-600";
    }

    if (type === "expense") {
      return "bg-red-100 text-red-600";
    }

    if (type === "income") {
      return "bg-emerald-100 text-emerald-600";
    }

    if (type === "goal") {
      return "bg-pink-100 text-pink-600";
    }

    if (type === "achievement") {
      return "bg-amber-100 text-amber-600";
    }

    return "bg-gray-100 text-gray-600";
  };

  // ==========================================
  // FILTERED ACTIVITIES
  // ==========================================

  const filteredActivities = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return activities.filter((activity) => {
      const matchesFilter =
        filter === "all" || activity.type === filter;

      const searchableText = [
        activity.title,
        activity.message,
        activity.studentName,
        activity.email,
        activity.studentId,
        activity.type,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !searchText || searchableText.includes(searchText);

      return matchesFilter && matchesSearch;
    });
  }, [activities, search, filter]);

  // ==========================================
  // STATISTICS
  // ==========================================

  const stats = useMemo(
    () => ({
      total: activities.length,

      auth: activities.filter(
        (item) => item.type === "auth"
      ).length,

      expenses: activities.filter(
        (item) => item.type === "expense"
      ).length,

      achievements: activities.filter(
        (item) => item.type === "achievement"
      ).length,
    }),
    [activities]
  );

  // ==========================================
  // FORMAT DATE
  // ==========================================

  const formatDate = (timestamp) => {
    if (!timestamp) return "Unknown date";

    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) {
      return "Unknown date";
    }

    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // ==========================================
  // TYPE LABEL
  // ==========================================

  const getTypeLabel = (type) => {
    const labels = {
      auth: "Authentication",
      expense: "Expense",
      income: "Income",
      goal: "Goal",
      achievement: "Achievement",
      other: "Other",
    };

    return labels[type] || "Activity";
  };

  // ==========================================
  // CLEAR ALL ACTIVITY LOGS
  // ==========================================

  const clearLogs = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete all activity logs?"
    );

    if (!confirmed) return;

    try {
      setClearing(true);
      setError("");

      const token = sessionStorage.getItem(
        "spendwise_admin_token"
      );

      if (!token) {
        throw new Error(
          "Admin session not found. Please login again."
        );
      }

      const response = await fetch(
        `${API_URL}/admin/activity-logs`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Failed to clear activity logs"
        );
      }

      setActivities([]);

      window.dispatchEvent(
        new CustomEvent("spendwise-activity-updated")
      );
    } catch (err) {
      console.error("Clear activity logs error:", err);

      setError(
        err.message || "Failed to clear activity logs"
      );
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="space-y-6">

      {/* HEADER */}

      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7AACEB] to-[#C6EBFD] text-white shadow-lg">
            <FaHistory className="text-xl" />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-gray-800 sm:text-3xl">
              Activity Logs
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Monitor student activity across SpendWise.
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={loadActivities}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-[#C6EBFD] bg-white px-4 py-3 text-sm font-semibold text-gray-700 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md disabled:opacity-60"
          >
            <FaSyncAlt
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          {activities.length > 0 && (
            <button
              onClick={clearLogs}
              disabled={clearing}
              className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-100 disabled:opacity-60"
            >
              <FaTrash />
              {clearing ? "Clearing..." : "Clear"}
            </button>
          )}
        </div>
      </motion.div>

      {/* ERROR */}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* STATISTICS */}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          icon={<FaHistory />}
          label="Total Activities"
          value={stats.total}
          iconClass="bg-blue-100 text-blue-600"
        />

        <StatCard
          icon={<FaSignInAlt />}
          label="Authentication"
          value={stats.auth}
          iconClass="bg-purple-100 text-purple-600"
        />

        <StatCard
          icon={<FaMoneyBillWave />}
          label="Expense Activity"
          value={stats.expenses}
          iconClass="bg-red-100 text-red-600"
        />

        <StatCard
          icon={<FaTrophy />}
          label="Achievements"
          value={stats.achievements}
          iconClass="bg-amber-100 text-amber-600"
        />
      </div>

      {/* SEARCH AND FILTER */}

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-[#E5EEF8] bg-white p-4 shadow-sm sm:p-5"
      >
        <div className="flex flex-col gap-4 lg:flex-row">

          <div className="relative flex-1">
            <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student, email, activity..."
              className="w-full rounded-2xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-[#7AACEB] focus:bg-white focus:ring-2 focus:ring-[#C6EBFD]"
            />
          </div>

          <div className="relative lg:w-64">
            <FaFilter className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="w-full appearance-none rounded-2xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm font-medium text-gray-700 outline-none transition focus:border-[#7AACEB] focus:bg-white focus:ring-2 focus:ring-[#C6EBFD]"
            >
              <option value="all">All Activities</option>
              <option value="auth">Authentication</option>
              <option value="income">Income</option>
              <option value="expense">Expenses</option>
              <option value="goal">Goals</option>
              <option value="achievement">Achievements</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>
      </motion.div>

      {/* ACTIVITY LIST */}

      <div className="rounded-3xl border border-[#E5EEF8] bg-white shadow-sm">
        <div className="border-b border-gray-100 px-5 py-4 sm:px-6">
          <h2 className="font-bold text-gray-800">
            Recent Activity
          </h2>

          <p className="mt-1 text-xs text-gray-400">
            Showing {filteredActivities.length} of{" "}
            {activities.length} activities
          </p>
        </div>

        {loading ? (
          <LoadingState />
        ) : filteredActivities.length === 0 ? (
          <EmptyState search={search} filter={filter} />
        ) : (
          <div className="divide-y divide-gray-100">
            <AnimatePresence>
              {filteredActivities.map((activity, index) => (
                <motion.div
                  key={
                    activity._id ||
                    activity.id ||
                    `${activity.timestamp}-${index}`
                  }
                  initial={{ opacity: 0, x: -15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 15 }}
                  transition={{
                    delay: Math.min(index * 0.025, 0.3),
                  }}
                  onClick={() => openActivityDetails(activity)}
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" ||
                      e.key === " "
                    ) {
                      e.preventDefault();
                      openActivityDetails(activity);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={`View full details for ${activity.title || "activity"}`}
                  className="cursor-pointer p-5 transition hover:bg-[#F5F9FF] focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#7AACEB] sm:px-6"
                >
                  <div className="flex items-start gap-4">

                    {/* ICON */}

                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${getIconStyle(
                        activity
                      )}`}
                    >
                      {getActivityIcon(activity)}
                    </div>

                    {/* ACTIVITY DETAILS */}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-semibold text-gray-800">
                              {activity.title || "Activity"}
                            </h3>

                            <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-gray-500">
                              {getTypeLabel(activity.type)}
                            </span>
                          </div>

                          <p className="mt-1 text-sm text-gray-500">
                            {activity.message ||
                              "No description available."}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5 text-xs text-gray-400">
                          <FaClock />
                          {formatDate(
                            activity.timestamp ||
                            activity.createdAt
                          )}
                        </div>
                      </div>

                      {/* STUDENT INFORMATION */}

                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        {activity.studentName && (
                          <div className="flex items-center gap-1.5 rounded-lg bg-[#F8FBFF] px-2.5 py-1.5 text-xs font-medium text-gray-600">
                            <FaUserGraduate className="text-[#7AACEB]" />
                            {activity.studentName}
                          </div>
                        )}

                        {activity.email && (
                          <span className="text-xs text-gray-400">
                            {activity.email}
                          </span>
                        )}

                        {activity.studentId && (
                          <span className="text-xs text-gray-300">
                            ID:{" "}
                            {typeof activity.studentId === "object"
                              ? activity.studentId._id ||
                                activity.studentId.id ||
                                ""
                              : activity.studentId}
                          </span>
                        )}
                      </div>

                      {/* VIEW DETAILS */}

                      <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-[#6396D8]">
                        View full activity details
                        <FaArrowRight className="transition-transform group-hover:translate-x-1" />
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
};

// ==========================================
// STAT CARD
// ==========================================

const StatCard = ({ icon, label, value, iconClass }) => (
  <motion.div
    whileHover={{ y: -3 }}
    className="rounded-2xl border border-[#E5EEF8] bg-white p-4 shadow-sm sm:p-5"
  >
    <div
      className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${iconClass}`}
    >
      {icon}
    </div>

    <p className="text-xs font-medium text-gray-400 sm:text-sm">
      {label}
    </p>

    <p className="mt-1 text-2xl font-bold text-gray-800">
      {value}
    </p>
  </motion.div>
);

// ==========================================
// LOADING STATE
// ==========================================

const LoadingState = () => (
  <div className="space-y-4 p-6">
    {[1, 2, 3, 4].map((item) => (
      <div key={item} className="flex animate-pulse gap-4">
        <div className="h-11 w-11 rounded-2xl bg-gray-100" />

        <div className="flex-1 space-y-2">
          <div className="h-4 w-1/3 rounded bg-gray-100" />
          <div className="h-3 w-2/3 rounded bg-gray-100" />
          <div className="h-3 w-1/4 rounded bg-gray-100" />
        </div>
      </div>
    ))}
  </div>
);

// ==========================================
// EMPTY STATE
// ==========================================

const EmptyState = ({ search, filter }) => {
  const isFiltered = search || filter !== "all";

  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[#F3F8FF] text-2xl text-[#7AACEB]">
        <FaHistory />
      </div>

      <h3 className="mt-4 font-bold text-gray-800">
        {isFiltered
          ? "No matching activity"
          : "No activity yet"}
      </h3>

      <p className="mt-2 max-w-md text-sm text-gray-400">
        {isFiltered
          ? "Try changing your search or activity filter."
          : "Student activity will appear here as users interact with SpendWise."}
      </p>
    </div>
  );
};

export default ActivityLogs;
