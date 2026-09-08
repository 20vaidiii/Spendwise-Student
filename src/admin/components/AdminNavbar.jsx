import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";

import {
  FaBars,
  FaBell,
  FaUserCircle,
  FaChevronDown,
  FaHistory,
  FaBullhorn,
  FaWallet,
  FaSignInAlt,
  FaSignOutAlt,
  FaUserPlus,
  FaTimes,
} from "react-icons/fa";

import { useAdminAuth } from "../context/AdminAuthContext";
import { getActivityLogs } from "../../utils/activityLogger";

const SETTINGS_KEY = "spendwise_admin_settings";
const READ_NOTIFICATIONS_KEY =
  "spendwise_admin_read_notifications";

const DEFAULT_SETTINGS = {
  notifications: true,
  activityNotifications: true,
  announcementNotifications: true,
  compactMode: false,
};

const AdminNavbar = ({ onMenuClick }) => {
  const { admin } = useAdminAuth();
  const navigate = useNavigate();

  const notificationRef = useRef(null);

  const [notificationOpen, setNotificationOpen] =
    useState(false);

  const [notifications, setNotifications] = useState([]);

  const [settings, setSettings] = useState(
    DEFAULT_SETTINGS
  );

  const [readIds, setReadIds] = useState([]);

  /* ===============================
      LOAD SETTINGS
  =============================== */

  const loadSettings = () => {
    try {
      const savedSettings =
        localStorage.getItem(SETTINGS_KEY);

      if (savedSettings) {
        const parsed = JSON.parse(savedSettings);

        setSettings({
          ...DEFAULT_SETTINGS,
          ...parsed,
        });
      } else {
        setSettings(DEFAULT_SETTINGS);
      }
    } catch (error) {
      console.error(
        "Failed to load admin settings:",
        error
      );

      setSettings(DEFAULT_SETTINGS);
    }
  };

  /* ===============================
      LOAD READ NOTIFICATIONS
  =============================== */

  const loadReadIds = () => {
    try {
      const saved = JSON.parse(
        localStorage.getItem(
          READ_NOTIFICATIONS_KEY
        ) || "[]"
      );

      setReadIds(Array.isArray(saved) ? saved : []);
    } catch (error) {
      console.error(
        "Failed to load read notifications:",
        error
      );

      setReadIds([]);
    }
  };

  /* ===============================
      LOAD NOTIFICATIONS
  =============================== */

  const loadNotifications = () => {
    try {
      const activities = getActivityLogs();

      let announcements = [];

      try {
        announcements = JSON.parse(
          localStorage.getItem(
            "spendwise_announcements"
          ) || "[]"
        );
      } catch {
        announcements = [];
      }

      const activityNotifications =
        activities.map((activity) => ({
          id: `activity-${activity.id}`,
          type: "activity",
          title: activity.title || "Activity",
          message:
            activity.message ||
            "A new activity was recorded.",
          timestamp:
            activity.timestamp ||
            new Date().toISOString(),
          action:
            activity.extra?.action ||
            activity.action ||
            "",
          original: activity,
        }));

      const announcementNotifications =
        announcements.map((announcement) => ({
          id: `announcement-${announcement.id}`,
          type: "announcement",
          title:
            announcement.title ||
            "New Announcement",
          message:
            announcement.message ||
            announcement.description ||
            "",
          timestamp:
            announcement.createdAt ||
            announcement.created_at ||
            new Date().toISOString(),
          action: "announcement",
          original: announcement,
        }));

      const combined = [
        ...activityNotifications,
        ...announcementNotifications,
      ];

      combined.sort(
        (a, b) =>
          new Date(b.timestamp) -
          new Date(a.timestamp)
      );

      setNotifications(combined);
    } catch (error) {
      console.error(
        "Failed to load notifications:",
        error
      );

      setNotifications([]);
    }
  };

  /* ===============================
      INITIAL LOAD
  =============================== */

  useEffect(() => {
    loadSettings();
    loadReadIds();
    loadNotifications();

    const handleActivityUpdate = () => {
      loadNotifications();
    };

    const handleAnnouncementUpdate = () => {
      loadNotifications();
    };

    const handleSettingsUpdate = () => {
      loadSettings();
      loadNotifications();
    };

    const handleStorage = () => {
      loadSettings();
      loadReadIds();
      loadNotifications();
    };

    window.addEventListener(
      "spendwise-activity-updated",
      handleActivityUpdate
    );

    window.addEventListener(
      "spendwise-announcements-updated",
      handleAnnouncementUpdate
    );

    window.addEventListener(
      "spendwise-admin-settings-updated",
      handleSettingsUpdate
    );

    window.addEventListener(
      "storage",
      handleStorage
    );

    return () => {
      window.removeEventListener(
        "spendwise-activity-updated",
        handleActivityUpdate
      );

      window.removeEventListener(
        "spendwise-announcements-updated",
        handleAnnouncementUpdate
      );

      window.removeEventListener(
        "spendwise-admin-settings-updated",
        handleSettingsUpdate
      );

      window.removeEventListener(
        "storage",
        handleStorage
      );
    };
  }, []);

  /* ===============================
      CLOSE DROPDOWN ON OUTSIDE CLICK
  =============================== */

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(
          event.target
        )
      ) {
        setNotificationOpen(false);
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

  /* ===============================
      FILTER BASED ON SETTINGS
  =============================== */

  const visibleNotifications = notifications.filter(
    (notification) => {
      if (!settings.notifications) {
        return false;
      }

      if (
        notification.type === "activity" &&
        !settings.activityNotifications
      ) {
        return false;
      }

      if (
        notification.type === "announcement" &&
        !settings.announcementNotifications
      ) {
        return false;
      }

      return true;
    }
  );

  /* ===============================
      UNREAD COUNT
  =============================== */

  const unreadNotifications =
    visibleNotifications.filter(
      (notification) =>
        !readIds.includes(notification.id)
    );

  const unreadCount = unreadNotifications.length;

  /* ===============================
      MARK AS READ
  =============================== */

  const markAsRead = (notificationId) => {
    const updatedReadIds = Array.from(
      new Set([...readIds, notificationId])
    );

    setReadIds(updatedReadIds);

    localStorage.setItem(
      READ_NOTIFICATIONS_KEY,
      JSON.stringify(updatedReadIds)
    );
  };

  /* ===============================
      MARK ALL AS READ
  =============================== */

  const markAllAsRead = () => {
    const allIds = visibleNotifications.map(
      (notification) => notification.id
    );

    const updatedReadIds = Array.from(
      new Set([...readIds, ...allIds])
    );

    setReadIds(updatedReadIds);

    localStorage.setItem(
      READ_NOTIFICATIONS_KEY,
      JSON.stringify(updatedReadIds)
    );
  };

  /* ===============================
      NOTIFICATION CLICK
  =============================== */

  const handleNotificationClick = (
    notification
  ) => {
    markAsRead(notification.id);

    if (notification.type === "activity") {
      setNotificationOpen(false);
      navigate("/admin/activity");
      return;
    }

    if (notification.type === "announcement") {
      setNotificationOpen(false);
      navigate("/admin/announcements");
    }
  };

  /* ===============================
      PROFILE CLICK
  =============================== */

  const handleProfileClick = () => {
    navigate("/admin/settings");
  };

  /* ===============================
      ICON
  =============================== */

  const getNotificationIcon = (
    notification
  ) => {
    if (notification.type === "announcement") {
      return <FaBullhorn />;
    }

    switch (notification.action) {
      case "login":
        return <FaSignInAlt />;

      case "logout":
        return <FaSignOutAlt />;

      case "register":
        return <FaUserPlus />;

      case "expense_added":
      case "expense_deleted":
        return <FaWallet />;

      default:
        return <FaHistory />;
    }
  };

  /* ===============================
      TIME
  =============================== */

  const formatTime = (timestamp) => {
    try {
      const date = new Date(timestamp);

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

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 shadow-sm backdrop-blur-xl">

      <div className="flex h-[76px] items-center justify-between px-4 sm:px-6 lg:px-8">

        {/* ===============================
            LEFT
        =============================== */}

        <div className="flex items-center gap-3">

          <button
            type="button"
            onClick={onMenuClick}
            className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F3F8FF] text-[#4773A9] transition hover:bg-[#E8F5FF] lg:hidden"
            aria-label="Open menu"
          >
            <FaBars />
          </button>

          <div>
            <p className="text-xs font-semibold text-slate-400">
              SpendWise
            </p>

            <h2 className="text-lg font-extrabold text-slate-800">
              Admin Panel
            </h2>
          </div>
        </div>

        {/* ===============================
            RIGHT
        =============================== */}

        <div className="flex items-center gap-2 sm:gap-4">

          {/* ===============================
              NOTIFICATION BUTTON
          =============================== */}

          <div
            ref={notificationRef}
            className="relative"
          >
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() =>
                setNotificationOpen(
                  (previous) => !previous
                )
              }
              className={`relative flex h-11 w-11 items-center justify-center rounded-2xl transition ${
                settings.notifications
                  ? "bg-[#F3F8FF] text-[#4773A9] hover:bg-[#E8F5FF]"
                  : "bg-slate-100 text-slate-400"
              }`}
              aria-label="Notifications"
            >
              <FaBell />

              {settings.notifications &&
                unreadCount > 0 && (
                  <>
                    <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white" />

                    <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-extrabold text-white shadow-md">
                      {unreadCount > 99
                        ? "99+"
                        : unreadCount}
                    </span>
                  </>
                )}
            </motion.button>

            {/* ===============================
                DROPDOWN
            =============================== */}

            <AnimatePresence>
              {notificationOpen && (
                <motion.div
                  initial={{
                    opacity: 0,
                    y: -10,
                    scale: 0.98,
                  }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    scale: 1,
                  }}
                  exit={{
                    opacity: 0,
                    y: -10,
                    scale: 0.98,
                  }}
                  transition={{
                    duration: 0.2,
                  }}
                  className="absolute right-0 top-14 z-50 w-[340px] max-w-[calc(100vw-24px)] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
                >

                  {/* HEADER */}

                  <div className="border-b border-slate-100 bg-gradient-to-r from-[#F8FBFF] to-[#FFF9FC] p-4">

                    <div className="flex items-center justify-between">

                      <div>
                        <h3 className="font-extrabold text-slate-800">
                          Notifications
                        </h3>

                        <p className="mt-1 text-xs text-slate-400">
                          {unreadCount > 0
                            ? `${unreadCount} unread notification${
                                unreadCount > 1
                                  ? "s"
                                  : ""
                              }`
                            : "You're all caught up"}
                        </p>
                      </div>

                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllAsRead}
                          className="text-xs font-bold text-[#4773A9] hover:underline"
                        >
                          Mark all read
                        </button>
                      )}

                    </div>
                  </div>

                  {/* CONTENT */}

                  <div className="max-h-[420px] overflow-y-auto">

                    {!settings.notifications ? (
                      <div className="px-6 py-10 text-center">

                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                          <FaBell />
                        </div>

                        <p className="mt-4 text-sm font-bold text-slate-700">
                          Notifications are disabled
                        </p>

                        <p className="mt-1 text-xs leading-5 text-slate-400">
                          Enable notifications from Admin
                          Settings.
                        </p>

                        <button
                          type="button"
                          onClick={() => {
                            setNotificationOpen(false);
                            navigate(
                              "/admin/settings"
                            );
                          }}
                          className="mt-4 rounded-xl bg-[#E8F5FF] px-4 py-2 text-xs font-bold text-[#4773A9]"
                        >
                          Open Settings
                        </button>

                      </div>
                    ) : visibleNotifications.length ===
                      0 ? (
                      <div className="px-6 py-10 text-center">

                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F5FF] text-[#4773A9]">
                          <FaBell />
                        </div>

                        <p className="mt-4 text-sm font-bold text-slate-700">
                          No notifications
                        </p>

                        <p className="mt-1 text-xs leading-5 text-slate-400">
                          New student activity and
                          announcements will appear here.
                        </p>

                      </div>
                    ) : (
                      visibleNotifications
                        .slice(0, 30)
                        .map((notification) => {
                          const isRead =
                            readIds.includes(
                              notification.id
                            );

                          return (
                            <button
                              key={notification.id}
                              type="button"
                              onClick={() =>
                                handleNotificationClick(
                                  notification
                                )
                              }
                              className={`flex w-full gap-3 border-b border-slate-100 p-4 text-left transition hover:bg-slate-50 ${
                                !isRead
                                  ? "bg-[#F8FBFF]"
                                  : "bg-white"
                              }`}
                            >

                              <div
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                  notification.type ===
                                  "announcement"
                                    ? "bg-[#E8D9FF] text-[#8060A8]"
                                    : "bg-[#E0FFFA] text-[#398C82]"
                                }`}
                              >
                                {getNotificationIcon(
                                  notification
                                )}
                              </div>

                              <div className="min-w-0 flex-1">

                                <div className="flex items-start gap-2">
                                  <p className="line-clamp-1 flex-1 text-xs font-extrabold text-slate-700">
                                    {notification.title}
                                  </p>

                                  {!isRead && (
                                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#7AACEB]" />
                                  )}
                                </div>

                                <p className="mt-1 line-clamp-2 text-[11px] leading-5 text-slate-400">
                                  {notification.message}
                                </p>

                                <p className="mt-2 text-[10px] font-medium text-slate-300">
                                  {formatTime(
                                    notification.timestamp
                                  )}
                                </p>

                              </div>
                            </button>
                          );
                        })
                    )}

                  </div>

                  {/* FOOTER */}

                  <div className="border-t border-slate-100 bg-slate-50/70 p-3">

                    <button
                      type="button"
                      onClick={() => {
                        setNotificationOpen(false);
                        navigate("/admin/activity");
                      }}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-white py-2.5 text-xs font-bold text-[#4773A9] shadow-sm transition hover:bg-[#F3F8FF]"
                    >
                      <FaHistory />
                      View Activity Logs
                    </button>

                  </div>

                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* ===============================
              ADMIN PROFILE
          =============================== */}

          <button
            type="button"
            onClick={handleProfileClick}
            className="group flex items-center gap-3 rounded-2xl p-1.5 pr-2 transition hover:bg-slate-50"
            aria-label="Open admin settings"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-[#C6EBFD] to-[#E0FFFA] text-[#4773A9] shadow-sm transition group-hover:shadow-md">
              <FaUserCircle className="text-3xl" />
            </div>

            <div className="hidden text-left sm:block">
              <p className="max-w-[150px] truncate text-sm font-extrabold text-slate-700">
                {admin?.name || "SpendWise Admin"}
              </p>

              <p className="max-w-[180px] truncate text-xs text-slate-400">
                {admin?.email ||
                  "admin@spendwise.com"}
              </p>
            </div>

            <FaChevronDown className="hidden text-xs text-slate-300 transition group-hover:text-[#4773A9] sm:block" />
          </button>

        </div>
      </div>
    </header>
  );
};

export default AdminNavbar;