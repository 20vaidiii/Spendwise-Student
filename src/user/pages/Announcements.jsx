
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { motion, AnimatePresence } from "framer-motion";

import {
  FaBullhorn,
  FaSearch,
  FaStar,
  FaCheckCircle,
  FaClock,
  FaInfoCircle,
  FaExclamationTriangle,
  FaGift,
  FaCheckDouble,
  FaSpinner,
  FaSyncAlt,
} from "react-icons/fa";

import { useAuth } from "../../context/AuthContext";

const API_URL = "/api";

const Announcements = () => {
  const { user } = useAuth();

  const studentId = user?.id || user?._id;

  const [announcements, setAnnouncements] = useState([]);
  const [readIds, setReadIds] = useState([]);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [savingIds, setSavingIds] = useState([]);
  const [markingAll, setMarkingAll] = useState(false);

  /* ======================================================
      API HELPER
  ====================================================== */

  const getToken = () => {
    return localStorage.getItem("spendwise_token");
  };

  const apiRequest = async (url, options = {}) => {
    const token = getToken();

    if (!token) {
      throw new Error(
        "Your session has expired. Please log in again."
      );
    }

    const response = await fetch(`${API_URL}${url}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || data.success === false) {
      throw new Error(
        data.message || `Request failed (${response.status})`
      );
    }

    return data;
  };

  /* ======================================================
      LOAD ANNOUNCEMENTS + READ STATUS FROM MONGODB
  ====================================================== */

  const loadAnnouncements = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [announcementData, readData] = await Promise.all([
        apiRequest("/announcements", {
          method: "GET",
        }),

        apiRequest("/announcements/read-status", {
          method: "GET",
        }),
      ]);

      const fetchedAnnouncements = Array.isArray(
        announcementData.announcements
      )
        ? announcementData.announcements
        : [];

      const fetchedReadIds = Array.isArray(readData.readIds)
        ? readData.readIds.map(String)
        : [];

      setAnnouncements(fetchedAnnouncements);
      setReadIds(fetchedReadIds);
    } catch (err) {
      console.error(
        "Failed to load student announcements:",
        err
      );

      setError(
        err.message || "Unable to load announcements."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  /* ======================================================
      INITIAL LOAD
  ====================================================== */

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements, studentId]);

  /* ======================================================
      MARK ONE ANNOUNCEMENT AS READ
  ====================================================== */

  const markAsRead = async (announcementId) => {
    const id = String(announcementId || "");

    if (!id || readIds.includes(id) || savingIds.includes(id)) {
      return;
    }

    setSavingIds((previous) => [...previous, id]);
    setError("");

    try {
      await apiRequest(
        `/announcements/${encodeURIComponent(id)}/read`,
        {
          method: "POST",
        }
      );

      setReadIds((previous) =>
        Array.from(new Set([...previous, id]))
      );
    } catch (err) {
      console.error("Mark announcement as read error:", err);

      setError(
        err.message || "Unable to mark announcement as read."
      );
    } finally {
      setSavingIds((previous) =>
        previous.filter((item) => item !== id)
      );
    }
  };

  /* ======================================================
      MARK ALL ANNOUNCEMENTS AS READ
  ====================================================== */

  const markAllAsRead = async () => {
    if (markingAll || unreadCount === 0) return;

    setMarkingAll(true);
    setError("");

    try {
      await apiRequest("/announcements/read-all", {
        method: "PUT",
      });

      const allIds = announcements
        .map((announcement) =>
          String(announcement._id || announcement.id || "")
        )
        .filter(Boolean);

      setReadIds((previous) =>
        Array.from(new Set([...previous, ...allIds]))
      );
    } catch (err) {
      console.error("Mark all as read error:", err);

      setError(
        err.message || "Unable to mark all announcements as read."
      );
    } finally {
      setMarkingAll(false);
    }
  };

  /* ======================================================
      HELPER — TYPE ICON
  ====================================================== */

  const getTypeIcon = (type) => {
    switch (type) {
      case "success":
        return <FaCheckCircle />;

      case "warning":
        return <FaExclamationTriangle />;

      case "celebration":
        return <FaGift />;

      case "info":
      default:
        return <FaInfoCircle />;
    }
  };

  /* ======================================================
      HELPER — TYPE LABEL
  ====================================================== */

  const getTypeLabel = (type) => {
    switch (type) {
      case "success":
        return "Success";

      case "warning":
        return "Warning";

      case "celebration":
        return "Celebration";

      case "info":
      default:
        return "Information";
    }
  };

  /* ======================================================
      HELPER — TYPE STYLE
  ====================================================== */

  const getTypeStyle = (type) => {
    switch (type) {
      case "success":
        return {
          icon: "bg-[#E0FFFA] text-[#398C82]",
          badge: "bg-[#E0FFFA] text-[#398C82]",
          line: "from-[#7AC9BE] to-[#E0FFFA]",
        };

      case "warning":
        return {
          icon: "bg-[#FFF4D6] text-[#C48A18]",
          badge: "bg-[#FFF4D6] text-[#C48A18]",
          line: "from-[#F3C969] to-[#FFF4D6]",
        };

      case "celebration":
        return {
          icon: "bg-[#FCE2DA] text-[#EF99B4]",
          badge: "bg-[#FCE2DA] text-[#D97894]",
          line: "from-[#EF99B4] to-[#FCE2DA]",
        };

      case "info":
      default:
        return {
          icon: "bg-[#E8F5FF] text-[#7AACEB]",
          badge: "bg-[#E8F5FF] text-[#4773A9]",
          line: "from-[#7AACEB] to-[#C6EBFD]",
        };
    }
  };

  /* ======================================================
      FORMAT DATE
  ====================================================== */

  const formatDate = (dateValue) => {
    try {
      const date = new Date(dateValue);

      if (Number.isNaN(date.getTime())) {
        return "Recently";
      }

      return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "Recently";
    }
  };

  /* ======================================================
      STATS
  ====================================================== */

  const totalCount = announcements.length;

  const unreadCount = announcements.filter((announcement) => {
    const id = String(announcement._id || announcement.id || "");

    return id && !readIds.includes(id);
  }).length;

  const importantCount = announcements.filter(
    (announcement) => Boolean(announcement.important)
  ).length;

  const readCount = totalCount - unreadCount;

  /* ======================================================
      FILTERED ANNOUNCEMENTS
  ====================================================== */

  const filteredAnnouncements = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return [...announcements]
      .filter((announcement) => {
        const id = String(
          announcement._id || announcement.id || ""
        );

        const isRead = readIds.includes(id);

        if (filter === "important") {
          return Boolean(announcement.important);
        }

        if (filter === "unread") {
          return !isRead;
        }

        if (filter === "read") {
          return isRead;
        }

        if (
          ["info", "success", "warning", "celebration"].includes(
            filter
          )
        ) {
          return announcement.type === filter;
        }

        return true;
      })
      .filter((announcement) => {
        if (!searchValue) return true;

        const title = announcement.title || "";
        const message = announcement.message || "";
        const type = announcement.type || "";

        return (
          title.toLowerCase().includes(searchValue) ||
          message.toLowerCase().includes(searchValue) ||
          type.toLowerCase().includes(searchValue)
        );
      })
      .sort((a, b) => {
        // Important announcements first
        if (Boolean(a.important) !== Boolean(b.important)) {
          return Number(Boolean(b.important)) -
            Number(Boolean(a.important));
        }

        // Newest announcements next
        return (
          new Date(b.createdAt || 0) -
          new Date(a.createdAt || 0)
        );
      });
  }, [announcements, search, filter, readIds]);

  /* ======================================================
      PAGE UI
  ====================================================== */

  return (
    <div className="min-h-screen">

      {/* PAGE HEADER */}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <div className="rounded-3xl border border-white/70 bg-white/70 p-6 shadow-sm backdrop-blur-xl sm:p-8">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">

            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7AACEB] to-[#EF99B4] text-white shadow-lg">
                <FaBullhorn className="text-xl" />
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9CA3AF]">
                  Stay updated
                </p>

                <h1 className="mt-1 text-2xl font-extrabold text-[#374151] sm:text-3xl">
                  Announcements
                </h1>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-[#9CA3AF]">
                  Stay informed about the latest updates,
                  important messages and celebrations from SpendWise.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={loadAnnouncements}
                disabled={loading}
                className="flex items-center justify-center gap-2 rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3 text-xs font-bold text-[#6B7280] transition hover:bg-[#F8FAFC] disabled:opacity-50"
              >
                <FaSyncAlt className={loading ? "animate-spin" : ""} />
                Refresh
              </button>

              {unreadCount > 0 && (
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={markAllAsRead}
                  disabled={markingAll}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#7AACEB] to-[#EF99B4] px-5 py-3 text-xs font-bold text-white shadow-md transition hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {markingAll ? (
                    <FaSpinner className="animate-spin" />
                  ) : (
                    <FaCheckDouble />
                  )}

                  {markingAll ? "Saving..." : "Mark all as read"}
                </motion.button>
              )}
            </div>

          </div>
        </div>
      </motion.div>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-600 sm:flex-row sm:items-center sm:justify-between">
          <span>{error}</span>

          <button
            type="button"
            onClick={loadAnnouncements}
            className="shrink-0 rounded-xl bg-red-100 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-200"
          >
            Try Again
          </button>
        </div>
      )}

      {/* STATS */}

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">

        <StatCard
          title="Total"
          value={totalCount}
          valueColor="text-[#374151]"
          delay={0.05}
        />

        <StatCard
          title="Unread"
          value={unreadCount}
          valueColor="text-[#EF99B4]"
          delay={0.1}
        />

        <StatCard
          title="Important"
          value={importantCount}
          valueColor="text-[#C48A18]"
          delay={0.15}
        />

        <StatCard
          title="Read"
          value={readCount}
          valueColor="text-[#398C82]"
          delay={0.2}
        />

      </div>

      {/* SEARCH + FILTER */}

      <div className="mb-6 rounded-3xl border border-white/70 bg-white/70 p-4 shadow-sm backdrop-blur-xl">
        <div className="flex flex-col gap-4 lg:flex-row">

          <div className="relative flex-1">
            <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-[#9CA3AF]" />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search announcements..."
              className="w-full rounded-2xl border border-[#E5E7EB] bg-white/80 py-3 pl-11 pr-4 text-sm text-[#374151] outline-none transition placeholder:text-[#B6BCC5] focus:border-[#C6EBFD] focus:ring-4 focus:ring-[#C6EBFD]/30"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {[
              { id: "all", label: "All" },
              { id: "unread", label: "Unread" },
              { id: "important", label: "Important" },
              { id: "info", label: "Info" },
              { id: "success", label: "Success" },
              { id: "warning", label: "Warning" },
              { id: "celebration", label: "Celebration" },
              { id: "read", label: "Read" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`whitespace-nowrap rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                  filter === item.id
                    ? "bg-[#374151] text-white shadow-sm"
                    : "bg-white text-[#6B7280] hover:bg-[#F8FAFC]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

        </div>
      </div>

      {/* ANNOUNCEMENT LIST */}

      {loading ? (
        <div className="rounded-3xl border border-white/70 bg-white/70 px-6 py-16 text-center shadow-sm backdrop-blur-xl">
          <FaSpinner className="mx-auto animate-spin text-3xl text-[#7AACEB]" />

          <p className="mt-4 text-sm font-semibold text-[#9CA3AF]">
            Loading announcements...
          </p>
        </div>
      ) : (
        <AnimatePresence mode="popLayout">

          {filteredAnnouncements.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-3xl border border-white/70 bg-white/70 px-6 py-16 text-center shadow-sm backdrop-blur-xl"
            >
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E8F5FF] text-[#7AACEB]">
                <FaBullhorn className="text-xl" />
              </div>

              <h3 className="mt-5 text-lg font-extrabold text-[#374151]">
                No announcements found
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#9CA3AF]">
                {search
                  ? "Try searching with a different keyword."
                  : filter !== "all"
                  ? "There are no announcements matching this filter."
                  : "There are currently no announcements from SpendWise Admin."}
              </p>
            </motion.div>
          ) : (
            <div className="space-y-4">
              {filteredAnnouncements.map((announcement, index) => {
                const id = String(
                  announcement._id || announcement.id || ""
                );

                const isRead = readIds.includes(id);
                const isSaving = savingIds.includes(id);

                const style = getTypeStyle(announcement.type);

                return (
                  <motion.article
                    layout
                    key={id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ delay: index * 0.04 }}
                    className={`relative overflow-hidden rounded-3xl border bg-white/80 shadow-sm backdrop-blur-xl transition hover:shadow-md ${
                      isRead
                        ? "border-white/70"
                        : "border-[#C6EBFD]"
                    }`}
                  >

                    {/* TOP GRADIENT LINE */}

                    <div
                      className={`h-1 w-full bg-gradient-to-r ${style.line}`}
                    />

                    <div className="p-5 sm:p-6">
                      <div className="flex gap-4">

                        {/* ICON */}

                        <div
                          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${style.icon}`}
                        >
                          {getTypeIcon(announcement.type)}
                        </div>

                        {/* CONTENT */}

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-start gap-2">
                            <h2 className="flex-1 text-base font-extrabold text-[#374151] sm:text-lg">
                              {announcement.title || "SpendWise Announcement"}
                            </h2>

                            {!isRead && (
                              <span className="rounded-full bg-[#EF99B4] px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider text-white">
                                New
                              </span>
                            )}
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-full px-2.5 py-1 text-[9px] font-bold ${style.badge}`}
                            >
                              {getTypeLabel(announcement.type)}
                            </span>

                            {announcement.important && (
                              <span className="flex items-center gap-1 rounded-full bg-[#FFF4D6] px-2.5 py-1 text-[9px] font-bold text-[#C48A18]">
                                <FaStar />
                                Important
                              </span>
                            )}

                            {isRead && (
                              <span className="flex items-center gap-1 rounded-full bg-[#E0FFFA] px-2.5 py-1 text-[9px] font-bold text-[#398C82]">
                                <FaCheckCircle />
                                Read
                              </span>
                            )}
                          </div>

                          {/* MESSAGE */}

                          <p className="mt-4 whitespace-pre-line text-sm leading-7 text-[#6B7280]">
                            {announcement.message || "No message available."}
                          </p>

                          {/* FOOTER */}

                          <div className="mt-5 flex flex-col gap-3 border-t border-[#F1F5F9] pt-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex flex-wrap items-center gap-3 text-[10px] text-[#A3AAB4]">
                              <span className="flex items-center gap-1.5">
                                <FaClock />
                                {formatDate(announcement.createdAt)}
                              </span>

                              <span className="hidden h-1 w-1 rounded-full bg-[#D1D5DB] sm:block" />

                              <span>From SpendWise Admin</span>
                            </div>

                            {!isRead && (
                              <button
                                type="button"
                                onClick={() => markAsRead(id)}
                                disabled={isSaving}
                                className="flex items-center justify-center gap-2 rounded-xl bg-[#F3F8FF] px-4 py-2.5 text-[10px] font-bold text-[#4773A9] transition hover:bg-[#E8F5FF] disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                {isSaving ? (
                                  <FaSpinner className="animate-spin" />
                                ) : (
                                  <FaCheckCircle />
                                )}

                                {isSaving ? "Saving..." : "Mark as read"}
                              </button>
                            )}
                          </div>
                        </div>

                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}

        </AnimatePresence>
      )}

    </div>
  );
};

/* ======================================================
    STAT CARD
====================================================== */

const StatCard = ({
  title,
  value,
  valueColor,
  delay,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="rounded-2xl border border-white/70 bg-white/70 p-4 shadow-sm backdrop-blur-xl"
    >
      <p className="text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF]">
        {title}
      </p>

      <p className={`mt-1 text-2xl font-extrabold ${valueColor}`}>
        {value}
      </p>
    </motion.div>
  );
};

export default Announcements;
