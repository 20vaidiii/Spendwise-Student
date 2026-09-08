import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

import {
  FaBars,
  FaBell,
  FaUserCircle,
  FaChevronDown,
  FaWallet,
  FaChartLine,
  FaTimes,
  FaBullhorn,
  FaStar,
} from "react-icons/fa";

import { useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { useExpenses } from "../../context/ExpenseContext";

const ANNOUNCEMENTS_KEY = "spendwise_announcements";

const Navbar = ({ onMenuClick }) => {
  const { user } = useAuth();

  const {
    totalExpenses,
    monthlyIncome,
    budget,
    currentSavings,
    streak,
    coins,
  } = useExpenses();

  const navigate = useNavigate();

  const [showNotifications, setShowNotifications] =
    useState(false);

  const [adminAnnouncements, setAdminAnnouncements] =
    useState([]);

  const [readAnnouncementIds, setReadAnnouncementIds] =
    useState([]);

  const notificationRef = useRef(null);

  /* ======================================================
      USER-SPECIFIC READ NOTIFICATION KEY
  ====================================================== */

  const readKey = user?.id
    ? `spendwise_student_read_notifications_${user.id}`
    : null;

  /* ======================================================
      LOAD ADMIN ANNOUNCEMENTS
  ====================================================== */

  const loadAnnouncements = () => {
    try {
      const saved = localStorage.getItem(
        ANNOUNCEMENTS_KEY
      );

      if (!saved) {
        setAdminAnnouncements([]);
        return;
      }

      const parsed = JSON.parse(saved);

      if (!Array.isArray(parsed)) {
        setAdminAnnouncements([]);
        return;
      }

      setAdminAnnouncements(parsed);
    } catch (error) {
      console.error(
        "Failed to load admin announcements:",
        error
      );

      setAdminAnnouncements([]);
    }
  };

  /* ======================================================
      LOAD READ ANNOUNCEMENTS
  ====================================================== */

  const loadReadAnnouncementIds = () => {
    if (!readKey) {
      setReadAnnouncementIds([]);
      return;
    }

    try {
      const saved = JSON.parse(
        localStorage.getItem(readKey) || "[]"
      );

      setReadAnnouncementIds(
        Array.isArray(saved) ? saved : []
      );
    } catch (error) {
      console.error(
        "Failed to load read notifications:",
        error
      );

      setReadAnnouncementIds([]);
    }
  };

  /* ======================================================
      INITIAL LOAD
  ====================================================== */

  useEffect(() => {
    loadAnnouncements();
    loadReadAnnouncementIds();

    const handleAnnouncementUpdate = () => {
      loadAnnouncements();
    };

    const handleStorage = () => {
      loadAnnouncements();
      loadReadAnnouncementIds();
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
      RELOAD WHEN USER CHANGES
  ====================================================== */

  useEffect(() => {
    loadReadAnnouncementIds();
  }, [user?.id]);

  /* ======================================================
      STUDENT FINANCIAL NOTIFICATIONS
  ====================================================== */

  const notifications = [];

  /* ======================================================
      ADMIN ANNOUNCEMENTS
  ====================================================== */

  adminAnnouncements.forEach((announcement) => {
    notifications.push({
      id: `announcement-${announcement.id}`,
      type: "announcement",
      icon: <FaBullhorn />,
      title:
        announcement.title ||
        "New SpendWise Announcement",
      message:
        announcement.message ||
        "You have a new announcement from SpendWise.",
      important: Boolean(announcement.important),
      createdAt:
        announcement.createdAt ||
        new Date().toISOString(),
    });
  });

  /* ======================================================
      INCOME NOTIFICATION
  ====================================================== */

  if (Number(monthlyIncome) > 0) {
    notifications.push({
      id: "income",
      type: "financial",
      icon: <FaWallet />,
      title: "Income updated",
      message: `Your monthly income is ₹${Number(
        monthlyIncome
      ).toLocaleString("en-IN")}.`,
    });
  }

  /* ======================================================
      BUDGET NOTIFICATION
  ====================================================== */

  if (Number(budget) > 0) {
    const budgetUsed =
      (Number(totalExpenses) / Number(budget)) * 100;

    if (budgetUsed >= 100) {
      notifications.push({
        id: "budget-danger",
        type: "financial",
        icon: <FaChartLine />,
        title: "Budget exceeded",
        message:
          "You have crossed your current budget.",
      });
    } else if (budgetUsed >= 80) {
      notifications.push({
        id: "budget-warning",
        type: "financial",
        icon: <FaChartLine />,
        title: "Budget warning",
        message: `You have used ${Math.round(
          budgetUsed
        )}% of your budget.`,
      });
    }
  }

  /* ======================================================
      SAVINGS NOTIFICATION
  ====================================================== */

  if (
    Number(monthlyIncome) > 0 &&
    Number(currentSavings) > 0
  ) {
    notifications.push({
      id: "savings",
      type: "financial",
      icon: <FaWallet />,
      title: "Great saving!",
      message: `You currently have ₹${Number(
        currentSavings
      ).toLocaleString("en-IN")} available as savings.`,
    });
  }

  /* ======================================================
      STREAK NOTIFICATION
  ====================================================== */

  if (Number(streak) > 0) {
    notifications.push({
      id: "streak",
      type: "financial",
      icon: (
        <span className="text-base">
          🔥
        </span>
      ),
      title: `${streak} day streak`,
      message:
        "Keep tracking your finances to maintain your streak!",
    });
  }

  /* ======================================================
      COINS NOTIFICATION
  ====================================================== */

  if (Number(coins) > 0) {
    notifications.push({
      id: "coins",
      type: "financial",
      icon: (
        <span className="text-base">
          🪙
        </span>
      ),
      title: `${coins} coins earned`,
      message:
        "Keep completing activities to earn more coins.",
    });
  }

  /* ======================================================
      DEFAULT NOTIFICATION
  ====================================================== */

  if (notifications.length === 0) {
    notifications.push({
      id: "welcome",
      type: "financial",
      icon: <FaBell />,
      title: "Welcome to SpendWise!",
      message:
        "Start adding your income and expenses to manage your money.",
    });
  }

  /* ======================================================
      UNREAD ADMIN ANNOUNCEMENTS
  ====================================================== */

  const unreadAnnouncementCount =
    adminAnnouncements.filter(
      (announcement) =>
        !readAnnouncementIds.includes(
          `announcement-${announcement.id}`
        )
    ).length;

  /* ======================================================
      TOTAL NOTIFICATION COUNT
  ====================================================== */

  const totalNotificationCount =
    unreadAnnouncementCount;

  /* ======================================================
      CLOSE DROPDOWN ON OUTSIDE CLICK
  ====================================================== */

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(
          event.target
        )
      ) {
        setShowNotifications(false);
      }
    };

    document.addEventListener(
      "mousedown",
      handleOutsideClick
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );
    };
  }, []);

  /* ======================================================
      PROFILE NAVIGATION
  ====================================================== */

  const openProfile = () => {
    setShowNotifications(false);
    navigate("/profile");
  };

  /* ======================================================
      NOTIFICATION TOGGLE
  ====================================================== */

  const toggleNotifications = () => {
    setShowNotifications(
      (previous) => !previous
    );
  };

  /* ======================================================
      MARK ANNOUNCEMENT AS READ
  ====================================================== */

  const markAnnouncementAsRead = (announcementId) => {
    if (!readKey) return;

    const updatedIds = Array.from(
      new Set([
        ...readAnnouncementIds,
        announcementId,
      ])
    );

    setReadAnnouncementIds(updatedIds);

    localStorage.setItem(
      readKey,
      JSON.stringify(updatedIds)
    );
  };

  /* ======================================================
      MARK ALL ANNOUNCEMENTS AS READ
  ====================================================== */

  const markAllAnnouncementsAsRead = () => {
    if (!readKey) return;

    const allIds = adminAnnouncements.map(
      (announcement) =>
        `announcement-${announcement.id}`
    );

    const updatedIds = Array.from(
      new Set([
        ...readAnnouncementIds,
        ...allIds,
      ])
    );

    setReadAnnouncementIds(updatedIds);

    localStorage.setItem(
      readKey,
      JSON.stringify(updatedIds)
    );
  };

  /* ======================================================
      ANNOUNCEMENT CLICK
  ====================================================== */

  const handleNotificationClick = (
    notification
  ) => {
    if (notification.type === "announcement") {
      markAnnouncementAsRead(notification.id);

      setShowNotifications(false);

      /*
        Currently opens dashboard.
        Later we can create a dedicated
        student announcements page.
      */

      navigate("/dashboard");
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/60 bg-white/60 px-4 py-3 shadow-sm backdrop-blur-xl sm:px-6 lg:px-8">

      <div className="flex items-center justify-between">

        {/* ==================================================
            LEFT SIDE
        ================================================== */}

        <div className="flex items-center gap-3">

          {/* Mobile Menu */}

          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={onMenuClick}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/80 text-[#374151] shadow-sm lg:hidden"
            aria-label="Open menu"
          >
            <FaBars />
          </motion.button>

          {/* Page Brand */}

          <div className="hidden sm:block">

            <p className="text-xs font-medium text-[#9CA3AF]">
              Personal Finance
            </p>

            <h2 className="text-lg font-extrabold text-[#374151]">
              SpendWise
              <span className="text-[#EF99B4]">
                .
              </span>
            </h2>

          </div>
        </div>

        {/* ==================================================
            RIGHT SIDE
        ================================================== */}

        <div className="flex items-center gap-3">

          {/* =================================================
              NOTIFICATION BUTTON
          ================================================= */}

          <div
            ref={notificationRef}
            className="relative"
          >

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.92 }}
              onClick={toggleNotifications}
              className={`relative flex h-10 w-10 items-center justify-center rounded-xl border border-white/80 bg-white/70 shadow-sm backdrop-blur-md transition ${
                showNotifications
                  ? "text-[#EF99B4]"
                  : "text-[#6B7280]"
              }`}
              aria-label="Notifications"
              aria-expanded={
                showNotifications
              }
            >

              <FaBell className="text-sm" />

              {/* UNREAD DOT */}

              {totalNotificationCount > 0 && (
                <>
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#EF99B4] ring-2 ring-white" />

                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#EF99B4] px-1 text-[9px] font-extrabold text-white shadow-md">
                    {totalNotificationCount > 99
                      ? "99+"
                      : totalNotificationCount}
                  </span>
                </>
              )}

            </motion.button>

            {/* =================================================
                NOTIFICATION DROPDOWN
            ================================================= */}

            <AnimatePresence>

              {showNotifications && (
                <motion.div
                  initial={{
                    opacity: 0,
                    y: -10,
                    scale: 0.96,
                  }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    scale: 1,
                  }}
                  exit={{
                    opacity: 0,
                    y: -10,
                    scale: 0.96,
                  }}
                  transition={{
                    duration: 0.2,
                  }}
                  className="absolute right-0 mt-3 w-[320px] overflow-hidden rounded-2xl border border-white/80 bg-white/95 shadow-2xl backdrop-blur-xl sm:w-[380px]"
                >

                  {/* HEADER */}

                  <div className="flex items-center justify-between border-b border-[#F1F5F9] px-4 py-3">

                    <div>

                      <h3 className="text-sm font-extrabold text-[#374151]">
                        Notifications
                      </h3>

                      <p className="text-[10px] text-[#9CA3AF]">
                        Your latest financial updates
                      </p>

                    </div>

                    <button
                      onClick={() =>
                        setShowNotifications(
                          false
                        )
                      }
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F8FAFC] text-[#9CA3AF] transition hover:bg-[#FCE2DA] hover:text-[#EF99B4]"
                      aria-label="Close notifications"
                    >
                      <FaTimes className="text-xs" />
                    </button>

                  </div>

                  {/* =================================================
                      ADMIN ANNOUNCEMENT ACTION
                  ================================================= */}

                  {unreadAnnouncementCount > 0 && (
                    <div className="border-b border-[#F1F5F9] bg-[#FFF9FC] px-4 py-2.5">

                      <button
                        type="button"
                        onClick={
                          markAllAnnouncementsAsRead
                        }
                        className="text-[10px] font-bold text-[#EF99B4] hover:underline"
                      >
                        Mark all announcements as read
                      </button>

                    </div>
                  )}

                  {/* =================================================
                      NOTIFICATION LIST
                  ================================================= */}

                  <div className="max-h-[390px] overflow-y-auto p-2">

                    {notifications.map(
                      (
                        notification,
                        index
                      ) => {

                        const isAnnouncement =
                          notification.type ===
                          "announcement";

                        const isUnreadAnnouncement =
                          isAnnouncement &&
                          !readAnnouncementIds.includes(
                            notification.id
                          );

                        return (
                          <motion.button
                            key={
                              notification.id
                            }
                            type="button"
                            onClick={() =>
                              handleNotificationClick(
                                notification
                              )
                            }
                            initial={{
                              opacity: 0,
                              x: 10,
                            }}
                            animate={{
                              opacity: 1,
                              x: 0,
                            }}
                            transition={{
                              delay:
                                index *
                                0.04,
                            }}
                            className={`flex w-full gap-3 rounded-xl p-3 text-left transition hover:bg-[#F8FAFC] ${
                              isUnreadAnnouncement
                                ? "bg-[#FFF9FC]"
                                : ""
                            }`}
                          >

                            {/* ICON */}

                            <div
                              className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                                isAnnouncement
                                  ? "bg-gradient-to-br from-[#FCE2DA] to-[#E8D9FF] text-[#EF99B4]"
                                  : "bg-gradient-to-br from-[#E0FFFA] to-[#C6EBFD] text-[#7AACEB]"
                              }`}
                            >

                              {notification.icon}

                              {isUnreadAnnouncement && (
                                <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-[#EF99B4] ring-2 ring-white" />
                              )}

                            </div>

                            {/* CONTENT */}

                            <div className="min-w-0 flex-1">

                              <div className="flex items-start gap-2">

                                <p className="flex-1 text-xs font-bold text-[#374151]">
                                  {notification.title}
                                </p>

                                {notification.important && (
                                  <FaStar className="mt-0.5 shrink-0 text-[10px] text-[#F3B63F]" />
                                )}

                              </div>

                              <p className="mt-1 text-[11px] leading-relaxed text-[#9CA3AF]">
                                {notification.message}
                              </p>

                              {isAnnouncement && (
                                <p className="mt-1 text-[9px] font-semibold text-[#EF99B4]">
                                  Announcement from SpendWise Admin
                                </p>
                              )}

                            </div>

                          </motion.button>
                        );
                      }
                    )}

                  </div>

                  {/* FOOTER */}

                  <div className="border-t border-[#F1F5F9] bg-[#FAFBFC] px-4 py-3">

                    <button
                      onClick={() => {
                        setShowNotifications(
                          false
                        );

                        navigate(
                          "/dashboard"
                        );
                      }}
                      className="w-full rounded-xl bg-gradient-to-r from-[#7AACEB] to-[#EF99B4] py-2 text-xs font-bold text-white shadow-sm transition hover:shadow-md"
                    >
                      View Dashboard
                    </button>

                  </div>

                </motion.div>
              )}

            </AnimatePresence>

          </div>

          {/* =================================================
              DIVIDER
          ================================================= */}

          <div className="hidden h-8 w-px bg-[#E5E7EB] sm:block" />

          {/* =================================================
              PROFILE
          ================================================= */}

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={openProfile}
            className="flex cursor-pointer items-center gap-2 rounded-2xl border border-white/80 bg-white/70 px-2 py-1.5 shadow-sm backdrop-blur-md transition hover:bg-white/90 sm:px-3"
            aria-label="Open profile"
          >

            {/* Avatar */}

            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#7AACEB] to-[#EF99B4] text-white shadow-sm">
              <FaUserCircle className="text-xl" />
            </div>

            {/* User Details */}

            <div className="hidden text-left sm:block">

              <p className="max-w-[130px] truncate text-sm font-bold text-[#374151]">
                {user?.name || "Student"}
              </p>

              <p className="max-w-[130px] truncate text-[10px] text-[#9CA3AF]">
                {user?.email ||
                  "student@example.com"}
              </p>

            </div>

            <FaChevronDown className="hidden text-[10px] text-[#9CA3AF] sm:block" />

          </motion.button>

        </div>
      </div>
    </header>
  );
};

export default Navbar;