import { useEffect, useMemo, useState } from "react";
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
} from "react-icons/fa";

import { useAuth } from "../../context/AuthContext";

const ANNOUNCEMENTS_KEY = "spendwise_announcements";

const Announcements = () => {
  const { user } = useAuth();

  const [announcements, setAnnouncements] =
    useState([]);

  const [readIds, setReadIds] = useState([]);

  const [search, setSearch] = useState("");

  const [filter, setFilter] = useState("all");

  const readKey = user?.id
    ? `spendwise_student_read_notifications_${user.id}`
    : null;

  /* ======================================================
      LOAD ANNOUNCEMENTS
  ====================================================== */

  const loadAnnouncements = () => {
    try {
      const saved = localStorage.getItem(
        ANNOUNCEMENTS_KEY
      );

      if (!saved) {
        setAnnouncements([]);
        return;
      }

      const parsed = JSON.parse(saved);

      setAnnouncements(
        Array.isArray(parsed) ? parsed : []
      );
    } catch (error) {
      console.error(
        "Failed to load announcements:",
        error
      );

      setAnnouncements([]);
    }
  };

  /* ======================================================
      LOAD READ IDS
  ====================================================== */

  const loadReadIds = () => {
    if (!readKey) {
      setReadIds([]);
      return;
    }

    try {
      const saved = JSON.parse(
        localStorage.getItem(readKey) || "[]"
      );

      setReadIds(
        Array.isArray(saved) ? saved : []
      );
    } catch (error) {
      console.error(
        "Failed to load read announcements:",
        error
      );

      setReadIds([]);
    }
  };

  /* ======================================================
      INITIAL LOAD + LIVE UPDATES
  ====================================================== */

  useEffect(() => {
    loadAnnouncements();
    loadReadIds();

    const handleAnnouncementUpdate = () => {
      loadAnnouncements();
    };

    const handleStorage = () => {
      loadAnnouncements();
      loadReadIds();
    };

    window.addEventListener(
      "spendwise-announcements-updated",
      handleAnnouncementUpdate
    );

    window.addEventListener(
      "storage",
      handleStorage
    );

    return () => {
      window.removeEventListener(
        "spendwise-announcements-updated",
        handleAnnouncementUpdate
      );

      window.removeEventListener(
        "storage",
        handleStorage
      );
    };
  }, [readKey]);

  /* ======================================================
      USER CHANGE
  ====================================================== */

  useEffect(() => {
    loadReadIds();
  }, [user?.id]);

  /* ======================================================
      MARK AS READ
  ====================================================== */

  const markAsRead = (announcementId) => {
    if (!readKey) return;

    const id = `announcement-${announcementId}`;

    const updatedIds = Array.from(
      new Set([...readIds, id])
    );

    setReadIds(updatedIds);

    localStorage.setItem(
      readKey,
      JSON.stringify(updatedIds)
    );
  };

  /* ======================================================
      MARK ALL AS READ
  ====================================================== */

  const markAllAsRead = () => {
    if (!readKey) return;

    const allIds = announcements.map(
      (announcement) =>
        `announcement-${announcement.id}`
    );

    const updatedIds = Array.from(
      new Set([...readIds, ...allIds])
    );

    setReadIds(updatedIds);

    localStorage.setItem(
      readKey,
      JSON.stringify(updatedIds)
    );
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
        return "Important";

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
          badge:
            "bg-[#E0FFFA] text-[#398C82]",
          line: "from-[#7AC9BE] to-[#E0FFFA]",
        };

      case "warning":
        return {
          icon:
            "bg-[#FFF4D6] text-[#C48A18]",
          badge:
            "bg-[#FFF4D6] text-[#C48A18]",
          line:
            "from-[#F3C969] to-[#FFF4D6]",
        };

      case "celebration":
        return {
          icon:
            "bg-[#FCE2DA] text-[#EF99B4]",
          badge:
            "bg-[#FCE2DA] text-[#D97894]",
          line:
            "from-[#EF99B4] to-[#FCE2DA]",
        };

      case "info":
      default:
        return {
          icon:
            "bg-[#E8F5FF] text-[#7AACEB]",
          badge:
            "bg-[#E8F5FF] text-[#4773A9]",
          line:
            "from-[#7AACEB] to-[#C6EBFD]",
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
      FILTERED ANNOUNCEMENTS
  ====================================================== */

  const filteredAnnouncements = useMemo(() => {
    const searchValue =
      search.trim().toLowerCase();

    return [...announcements]
      .filter((announcement) => {
        if (filter === "important") {
          return Boolean(announcement.important);
        }

        if (filter === "unread") {
          return !readIds.includes(
            `announcement-${announcement.id}`
          );
        }

        if (filter === "read") {
          return readIds.includes(
            `announcement-${announcement.id}`
          );
        }

        if (
          [
            "info",
            "success",
            "warning",
            "celebration",
          ].includes(filter)
        ) {
          return (
            announcement.type === filter
          );
        }

        return true;
      })
      .filter((announcement) => {
        if (!searchValue) return true;

        const title =
          announcement.title || "";

        const message =
          announcement.message || "";

        const type =
          announcement.type || "";

        return (
          title
            .toLowerCase()
            .includes(searchValue) ||
          message
            .toLowerCase()
            .includes(searchValue) ||
          type
            .toLowerCase()
            .includes(searchValue)
        );
      })
      .sort(
        (a, b) =>
          new Date(
            b.createdAt || 0
          ) -
          new Date(
            a.createdAt || 0
          )
      );
  }, [
    announcements,
    search,
    filter,
    readIds,
  ]);

  /* ======================================================
      STATS
  ====================================================== */

  const totalCount = announcements.length;

  const unreadCount = announcements.filter(
    (announcement) =>
      !readIds.includes(
        `announcement-${announcement.id}`
      )
  ).length;

  const importantCount =
    announcements.filter(
      (announcement) =>
        Boolean(announcement.important)
    ).length;

  const readCount =
    totalCount - unreadCount;

  return (
    <div className="min-h-screen">

      {/* ==================================================
          PAGE HEADER
      ================================================== */}

      <motion.div
        initial={{
          opacity: 0,
          y: 20,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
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
                  Stay informed about the latest
                  updates, important messages and
                  celebrations from SpendWise.
                </p>
              </div>

            </div>

            {unreadCount > 0 && (
              <motion.button
                whileHover={{
                  scale: 1.03,
                }}
                whileTap={{
                  scale: 0.97,
                }}
                type="button"
                onClick={markAllAsRead}
                className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#7AACEB] to-[#EF99B4] px-5 py-3 text-xs font-bold text-white shadow-md transition hover:shadow-lg"
              >
                <FaCheckDouble />
                Mark all as read
              </motion.button>
            )}

          </div>

        </div>
      </motion.div>

      {/* ==================================================
          STATS
      ================================================== */}

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">

        <motion.div
          initial={{
            opacity: 0,
            y: 15,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            delay: 0.05,
          }}
          className="rounded-2xl border border-white/70 bg-white/70 p-4 shadow-sm backdrop-blur-xl"
        >
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF]">
            Total
          </p>

          <p className="mt-1 text-2xl font-extrabold text-[#374151]">
            {totalCount}
          </p>
        </motion.div>

        <motion.div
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
          className="rounded-2xl border border-white/70 bg-white/70 p-4 shadow-sm backdrop-blur-xl"
        >
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF]">
            Unread
          </p>

          <p className="mt-1 text-2xl font-extrabold text-[#EF99B4]">
            {unreadCount}
          </p>
        </motion.div>

        <motion.div
          initial={{
            opacity: 0,
            y: 15,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            delay: 0.15,
          }}
          className="rounded-2xl border border-white/70 bg-white/70 p-4 shadow-sm backdrop-blur-xl"
        >
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF]">
            Important
          </p>

          <p className="mt-1 text-2xl font-extrabold text-[#C48A18]">
            {importantCount}
          </p>
        </motion.div>

        <motion.div
          initial={{
            opacity: 0,
            y: 15,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            delay: 0.2,
          }}
          className="rounded-2xl border border-white/70 bg-white/70 p-4 shadow-sm backdrop-blur-xl"
        >
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF]">
            Read
          </p>

          <p className="mt-1 text-2xl font-extrabold text-[#398C82]">
            {readCount}
          </p>
        </motion.div>

      </div>

      {/* ==================================================
          SEARCH + FILTER
      ================================================== */}

      <div className="mb-6 rounded-3xl border border-white/70 bg-white/70 p-4 shadow-sm backdrop-blur-xl">

        <div className="flex flex-col gap-4 lg:flex-row">

          {/* SEARCH */}

          <div className="relative flex-1">

            <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-[#9CA3AF]" />

            <input
              type="text"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search announcements..."
              className="w-full rounded-2xl border border-[#E5E7EB] bg-white/80 py-3 pl-11 pr-4 text-sm text-[#374151] outline-none transition placeholder:text-[#B6BCC5] focus:border-[#C6EBFD] focus:ring-4 focus:ring-[#C6EBFD]/30"
            />

          </div>

          {/* FILTERS */}

          <div className="flex gap-2 overflow-x-auto pb-1">

            {[
              {
                id: "all",
                label: "All",
              },
              {
                id: "unread",
                label: "Unread",
              },
              {
                id: "important",
                label: "Important",
              },
              {
                id: "info",
                label: "Info",
              },
              {
                id: "success",
                label: "Success",
              },
              {
                id: "warning",
                label: "Warning",
              },
              {
                id: "celebration",
                label: "Celebration",
              },
              {
                id: "read",
                label: "Read",
              },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  setFilter(item.id)
                }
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

      {/* ==================================================
          ANNOUNCEMENT LIST
      ================================================== */}

      <AnimatePresence mode="popLayout">

        {filteredAnnouncements.length === 0 ? (

          <motion.div
            initial={{
              opacity: 0,
              scale: 0.98,
            }}
            animate={{
              opacity: 1,
              scale: 1,
            }}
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

            {filteredAnnouncements.map(
              (
                announcement,
                index
              ) => {

                const announcementId =
                  `announcement-${announcement.id}`;

                const isRead =
                  readIds.includes(
                    announcementId
                  );

                const style =
                  getTypeStyle(
                    announcement.type
                  );

                return (
                  <motion.article
                    layout
                    key={announcement.id}
                    initial={{
                      opacity: 0,
                      y: 20,
                    }}
                    animate={{
                      opacity: 1,
                      y: 0,
                    }}
                    exit={{
                      opacity: 0,
                      y: -10,
                    }}
                    transition={{
                      delay:
                        index * 0.04,
                    }}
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
                          {getTypeIcon(
                            announcement.type
                          )}
                        </div>

                        {/* CONTENT */}

                        <div className="min-w-0 flex-1">

                          <div className="flex flex-wrap items-start gap-2">

                            <h2 className="flex-1 text-base font-extrabold text-[#374151] sm:text-lg">
                              {announcement.title ||
                                "SpendWise Announcement"}
                            </h2>

                            {/* UNREAD */}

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
                              {getTypeLabel(
                                announcement.type
                              )}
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
                            {announcement.message ||
                              "No message available."}
                          </p>

                          {/* FOOTER */}

                          <div className="mt-5 flex flex-col gap-3 border-t border-[#F1F5F9] pt-4 sm:flex-row sm:items-center sm:justify-between">

                            <div className="flex flex-wrap items-center gap-3 text-[10px] text-[#A3AAB4]">

                              <span className="flex items-center gap-1.5">
                                <FaClock />
                                {formatDate(
                                  announcement.createdAt
                                )}
                              </span>

                              <span className="hidden h-1 w-1 rounded-full bg-[#D1D5DB] sm:block" />

                              <span>
                                From SpendWise Admin
                              </span>

                            </div>

                            {!isRead && (
                              <button
                                type="button"
                                onClick={() =>
                                  markAsRead(
                                    announcement.id
                                  )
                                }
                                className="flex items-center justify-center gap-2 rounded-xl bg-[#F3F8FF] px-4 py-2.5 text-[10px] font-bold text-[#4773A9] transition hover:bg-[#E8F5FF]"
                              >
                                <FaCheckCircle />
                                Mark as read
                              </button>
                            )}

                          </div>

                        </div>

                      </div>

                    </div>

                  </motion.article>
                );
              }
            )}

          </div>

        )}

      </AnimatePresence>

    </div>
  );
};

export default Announcements;