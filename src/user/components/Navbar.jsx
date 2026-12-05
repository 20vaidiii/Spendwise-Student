
import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

import {
  FaBars,
  FaBell,
  FaUserCircle,
  FaChevronDown,
  FaWallet,
  FaTimes,
  FaBullhorn,
  FaStar,
  FaCheckCircle,
  FaSpinner,
  FaEnvelope,
} from "react-icons/fa";

import { useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { useExpenses } from "../../context/ExpenseContext";

const API_URL = "/api";

const Navbar = ({ onMenuClick }) => {
  const { user } = useAuth();

  const {
    monthlyIncome,
    currentSavings,
    streak,
    coins,
  } = useExpenses();

  const navigate = useNavigate();

  const [showNotifications, setShowNotifications] = useState(false);
  const [adminAnnouncements, setAdminAnnouncements] = useState([]);
  const [readAnnouncementIds, setReadAnnouncementIds] = useState([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [savingIds, setSavingIds] = useState([]);
  const [markingAll, setMarkingAll] = useState(false);

  const notificationRef = useRef(null);

  const studentId = user?.id || user?._id;

  /* API HELPER */

  const apiRequest = async (url, options = {}) => {
    const token = localStorage.getItem("spendwise_token");

    if (!token) {
      throw new Error("Your session has expired. Please log in again.");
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

  /* LOAD ANNOUNCEMENTS AND READ STATUS */

  const loadNotifications = useCallback(async () => {
    if (!studentId) {
      setAdminAnnouncements([]);
      setReadAnnouncementIds([]);
      return;
    }

    setLoadingNotifications(true);

    try {
      const [announcementData, readData] = await Promise.all([
        apiRequest("/announcements", {
          method: "GET",
        }),

        apiRequest("/announcements/read-status", {
          method: "GET",
        }),
      ]);

      const announcements = Array.isArray(
        announcementData.announcements
      )
        ? announcementData.announcements
        : [];

      const readIds = Array.isArray(readData.readAnnouncementIds)
        ? readData.readAnnouncementIds.map(String)
        : [];

      setAdminAnnouncements(announcements);
      setReadAnnouncementIds(readIds);
    } catch (error) {
      console.error("Failed to load navbar notifications:", error);
    } finally {
      setLoadingNotifications(false);
    }
  }, [studentId]);

  /* INITIAL LOAD + USER CHANGE */

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  /* LISTEN FOR ANNOUNCEMENT UPDATES */

  useEffect(() => {
    const handleAnnouncementUpdate = () => {
      loadNotifications();
    };

    window.addEventListener(
      "spendwise-announcements-updated",
      handleAnnouncementUpdate
    );

    return () => {
      window.removeEventListener(
        "spendwise-announcements-updated",
        handleAnnouncementUpdate
      );
    };
  }, [loadNotifications]);

  /* NOTIFICATIONS */

  const notifications = [];

  adminAnnouncements.forEach((announcement) => {
    const id = String(
      announcement._id || announcement.id || ""
    );

    if (!id) return;

    notifications.push({
      id,
      type: "announcement",
      icon: <FaBullhorn />,
      title:
        announcement.title || "New SpendWise Announcement",
      message:
        announcement.message ||
        "You have a new announcement from SpendWise.",
      important: Boolean(announcement.important),
      createdAt: announcement.createdAt || null,
    });
  });

  /* INCOME NOTIFICATION */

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

  /* SAVINGS NOTIFICATION */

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

  /* STREAK NOTIFICATION */

  if (Number(streak) > 0) {
    notifications.push({
      id: "streak",
      type: "financial",
      icon: <span className="text-base">🔥</span>,
      title: `${streak} day streak`,
      message:
        "Keep tracking your finances to maintain your streak!",
    });
  }

  /* COINS NOTIFICATION */

  if (Number(coins) > 0) {
    notifications.push({
      id: "coins",
      type: "financial",
      icon: <span className="text-base">🪙</span>,
      title: `${coins} coins earned`,
      message:
        "Keep completing activities to earn more coins.",
    });
  }

  /* DEFAULT NOTIFICATION */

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

  /* UNREAD COUNT */

  const unreadAnnouncementCount = adminAnnouncements.filter(
    (announcement) => {
      const id = String(
        announcement._id || announcement.id || ""
      );

      return id && !readAnnouncementIds.includes(id);
    }
  ).length;

  const totalNotificationCount = unreadAnnouncementCount;

  /* MARK ONE ANNOUNCEMENT AS READ */

  const markAnnouncementAsRead = async (announcementId) => {
    const id = String(announcementId || "");

    if (
      !id ||
      readAnnouncementIds.includes(id) ||
      savingIds.includes(id)
    ) {
      return true;
    }

    setSavingIds((previous) => [...previous, id]);

    try {
      await apiRequest(
        `/announcements/${encodeURIComponent(id)}/read`,
        {
          method: "POST",
        }
      );

      setReadAnnouncementIds((previous) =>
        Array.from(new Set([...previous, id]))
      );

      return true;
    } catch (error) {
      console.error("Mark announcement as read error:", error);
      return false;
    } finally {
      setSavingIds((previous) =>
        previous.filter((item) => item !== id)
      );
    }
  };

  /* MARK ALL ANNOUNCEMENTS AS READ */

  const markAllAnnouncementsAsRead = async () => {
    if (markingAll || unreadAnnouncementCount === 0) return;

    setMarkingAll(true);

    try {
      await apiRequest("/announcements/read-all", {
        method: "PUT",
      });

      const allIds = adminAnnouncements
        .map((announcement) =>
          String(announcement._id || announcement.id || "")
        )
        .filter(Boolean);

      setReadAnnouncementIds((previous) =>
        Array.from(new Set([...previous, ...allIds]))
      );
    } catch (error) {
      console.error("Mark all announcements as read error:", error);
    } finally {
      setMarkingAll(false);
    }
  };

  /* ANNOUNCEMENT CLICK */

  const handleNotificationClick = async (notification) => {
    if (notification.type === "announcement") {
      const success = await markAnnouncementAsRead(notification.id);

      if (!success) return;

      setShowNotifications(false);
      navigate("/announcements");
    }
  };

  /* CLOSE DROPDOWN ON OUTSIDE CLICK */

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setShowNotifications(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  /* PROFILE NAVIGATION */

  const openProfile = () => {
    setShowNotifications(false);
    navigate("/profile");
  };

  /* CONTACT US NAVIGATION */

  const openContact = () => {
    setShowNotifications(false);
    navigate("/contact");
  };

  /* NOTIFICATION TOGGLE */

  const toggleNotifications = () => {
    const nextState = !showNotifications;

    setShowNotifications(nextState);

    if (nextState) {
      loadNotifications();
    }
  };

  /* RENDER */

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/70 bg-white/80 px-3 py-3 shadow-[0_4px_20px_rgba(122,172,235,0.08)] backdrop-blur-2xl sm:px-6 lg:px-8">

      <div className="flex min-w-0 items-center justify-between gap-3">

        {/* LEFT SIDE */}

        <div className="flex min-w-0 items-center gap-3">

          {onMenuClick && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={onMenuClick}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E8F1FC] bg-white/90 text-[#4773A9] shadow-sm transition hover:bg-[#EAF4FF] lg:hidden"
              aria-label="Open menu"
            >
              <FaBars />
            </motion.button>
          )}

          <div className={onMenuClick ? "hidden sm:block" : "block"}>
            <p className="text-xs font-medium tracking-wide text-[#9CA3AF]">
              Personal Finance
            </p>

            <h2 className="text-lg font-extrabold tracking-tight text-[#374151]">
              SpendWise
              <span className="text-[#EF99B4]">.</span>
            </h2>
          </div>
        </div>

        {/* RIGHT SIDE */}

        <div className="flex min-w-0 items-center gap-2 sm:gap-3">

          {/* CONTACT US */}

          <motion.button
            type="button"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            onClick={openContact}
            className="flex shrink-0 items-center gap-2 rounded-xl border border-[#C6EBFD] bg-white/90 px-2.5 py-2.5 text-sm font-bold text-[#4773A9] shadow-sm transition hover:border-[#7AACEB] hover:bg-[#EAF4FF] sm:px-3"
            aria-label="Contact Us"
          >
            <FaEnvelope />
            <span className="hidden sm:inline">Contact Us</span>
          </motion.button>

          {/* NOTIFICATIONS */}

          <div ref={notificationRef} className="relative shrink-0">

            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.92 }}
              onClick={toggleNotifications}
              className={`relative flex h-10 w-10 items-center justify-center rounded-xl border border-white/80 bg-white/90 shadow-sm backdrop-blur-md transition hover:border-[#C6EBFD] hover:bg-[#F3F8FF] ${
                showNotifications
                  ? "text-[#EF99B4]"
                  : "text-[#6B7280]"
              }`}
              aria-label="Notifications"
              aria-expanded={showNotifications}
              aria-haspopup="true"
            >
              <FaBell className="text-sm" />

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

            {/* NOTIFICATION DROPDOWN */}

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
                  transition={{ duration: 0.2 }}
                  className="fixed left-3 right-3 top-[68px] z-50 mx-auto max-w-[420px] max-h-[calc(100dvh-84px)] overflow-hidden rounded-2xl border border-white/80 bg-white/95 shadow-2xl backdrop-blur-xl md:absolute md:left-auto md:right-0 md:top-full md:mx-0 md:mt-3 md:w-[380px] md:max-w-none"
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

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={loadNotifications}
                        disabled={loadingNotifications}
                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F8FAFC] text-[#9CA3AF] transition hover:bg-[#E8F5FF] hover:text-[#7AACEB] disabled:opacity-50"
                        aria-label="Refresh notifications"
                      >
                        <FaSpinner
                          className={
                            loadingNotifications ? "animate-spin" : ""
                          }
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowNotifications(false)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F8FAFC] text-[#9CA3AF] transition hover:bg-[#FCE2DA] hover:text-[#EF99B4]"
                        aria-label="Close notifications"
                      >
                        <FaTimes className="text-xs" />
                      </button>
                    </div>
                  </div>

                  {/* MARK ALL AS READ */}

                  {unreadAnnouncementCount > 0 && (
                    <div className="flex items-center justify-between border-b border-[#F1F5F9] bg-[#FFF9FC] px-4 py-2.5">
                      <p className="text-[10px] font-medium text-[#9CA3AF]">
                        {unreadAnnouncementCount} unread announcement(s)
                      </p>

                      <button
                        type="button"
                        onClick={markAllAnnouncementsAsRead}
                        disabled={markingAll}
                        className="flex items-center gap-1.5 text-[10px] font-bold text-[#EF99B4] hover:underline disabled:opacity-50"
                      >
                        {markingAll ? (
                          <FaSpinner className="animate-spin" />
                        ) : (
                          <FaCheckCircle />
                        )}

                        {markingAll ? "Saving..." : "Mark all as read"}
                      </button>
                    </div>
                  )}

                  {/* NOTIFICATION LIST */}

                  <div className="max-h-[min(390px,calc(100dvh-230px))] overflow-y-auto overscroll-contain p-2">

                    {loadingNotifications && notifications.length === 0 ? (
                      <div className="py-10 text-center">
                        <FaSpinner className="mx-auto animate-spin text-xl text-[#7AACEB]" />

                        <p className="mt-3 text-xs text-[#9CA3AF]">
                          Loading notifications...
                        </p>
                      </div>
                    ) : (
                      notifications.map((notification, index) => {
                        const isAnnouncement =
                          notification.type === "announcement";

                        const isRead =
                          isAnnouncement &&
                          readAnnouncementIds.includes(notification.id);

                        const isUnreadAnnouncement =
                          isAnnouncement && !isRead;

                        const isSaving =
                          savingIds.includes(notification.id);

                        return (
                          <motion.div
                            key={notification.id}
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.04 }}
                            className={`flex gap-3 rounded-xl p-3 transition hover:bg-[#F8FAFC] ${
                              isUnreadAnnouncement ? "bg-[#FFF9FC]" : ""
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
                              <button
                                type="button"
                                onClick={() =>
                                  handleNotificationClick(notification)
                                }
                                className="w-full text-left"
                              >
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
                              </button>

                              {/* INDIVIDUAL MARK AS READ */}

                              {isAnnouncement && (
                                <div className="mt-2 flex items-center justify-between">
                                  {isRead ? (
                                    <span className="flex items-center gap-1 text-[9px] font-bold text-[#398C82]">
                                      <FaCheckCircle />
                                      Read
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={isSaving}
                                      onClick={() =>
                                        markAnnouncementAsRead(
                                          notification.id
                                        )
                                      }
                                      className="flex items-center gap-1.5 rounded-lg bg-[#F3F8FF] px-2.5 py-1.5 text-[9px] font-bold text-[#4773A9] transition hover:bg-[#E8F5FF] disabled:opacity-50"
                                    >
                                      {isSaving ? (
                                        <FaSpinner className="animate-spin" />
                                      ) : (
                                        <FaCheckCircle />
                                      )}

                                      {isSaving
                                        ? "Saving..."
                                        : "Mark as read"}
                                    </button>
                                  )}

                                  <span className="text-[9px] text-[#B6BCC5]">
                                    {notification.createdAt
                                      ? new Date(
                                          notification.createdAt
                                        ).toLocaleDateString("en-IN")
                                      : ""}
                                  </span>
                                </div>
                              )}
                            </div>
                          </motion.div>
                        );
                      })
                    )}

                  </div>

                  {/* FOOTER */}

                  <div className="border-t border-[#F1F5F9] bg-[#FAFBFC] px-4 py-3">
                    <button
                      type="button"
                      onClick={() => {
                        setShowNotifications(false);
                        navigate("/announcements");
                      }}
                      className="w-full rounded-xl bg-gradient-to-r from-[#7AACEB] to-[#EF99B4] py-2.5 text-xs font-bold text-white shadow-sm transition hover:shadow-md"
                    >
                      View All Announcements
                    </button>
                  </div>

                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* DIVIDER */}

          <div className="hidden h-8 w-px bg-[#E5E7EB] sm:block" />

          {/* PROFILE */}

          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={openProfile}
            className="flex shrink-0 cursor-pointer items-center gap-2 rounded-2xl border border-white/80 bg-white/80 px-2 py-1.5 shadow-sm backdrop-blur-md transition hover:border-[#C6EBFD] hover:bg-white sm:px-3"
            aria-label="Open profile"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#7AACEB] to-[#EF99B4] text-white shadow-sm">
              <FaUserCircle className="text-xl" />
            </div>

            <div className="hidden min-w-0 text-left sm:block">
              <p className="max-w-[130px] truncate text-sm font-bold text-[#374151]">
                {user?.name || "Student"}
              </p>

              <p className="max-w-[130px] truncate text-[10px] text-[#9CA3AF]">
                {user?.email || "student@example.com"}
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
