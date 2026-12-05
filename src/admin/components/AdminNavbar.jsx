
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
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
} from "react-icons/fa";

import { useAdminAuth } from "../context/AdminAuthContext";
import { getActivityLogs } from "../../utils/activityLogger";

const API_URL = "/api";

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

  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [readIds, setReadIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingReadIds, setSavingReadIds] = useState(false);

  // ==========================================
  // ADMIN API REQUEST
  // ==========================================

  const adminRequest = useCallback(async (endpoint, options = {}) => {
    const token = sessionStorage.getItem("spendwise_admin_token");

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

    if (!response.ok || data.success === false) {
      throw new Error(
        data.message || `Request failed (${response.status})`
      );
    }

    return data;
  }, []);

  // ==========================================
  // NORMALIZE API RESPONSE
  // ==========================================

  const normalizeArray = (response, keys = []) => {
    if (Array.isArray(response)) return response;

    for (const key of keys) {
      if (Array.isArray(response?.[key])) {
        return response[key];
      }

      if (Array.isArray(response?.data?.[key])) {
        return response.data[key];
      }
    }

    if (Array.isArray(response?.data)) {
      return response.data;
    }

    return [];
  };

  // ==========================================
  // LOAD SETTINGS FROM MONGODB
  // ==========================================

  const loadSettings = useCallback(async () => {
    try {
      const data = await adminRequest("/admin/settings");

      const savedSettings =
        data.settings || data.data?.settings || {};

      setSettings({
        ...DEFAULT_SETTINGS,
        ...savedSettings,
      });

      setReadIds(
        Array.isArray(savedSettings.readNotificationIds)
          ? savedSettings.readNotificationIds
          : []
      );
    } catch (error) {
      console.error("Failed to load admin settings:", error);
    }
  }, [adminRequest]);

  // ==========================================
  // SAVE READ IDS TO MONGODB
  // ==========================================

  const saveReadIds = async (updatedReadIds) => {
    setSavingReadIds(true);

    try {
      const data = await adminRequest("/admin/settings", {
        method: "PUT",
        body: JSON.stringify({
          readNotificationIds: updatedReadIds,
        }),
      });

      const savedSettings =
        data.settings || data.data?.settings;

      if (savedSettings) {
        setSettings((previous) => ({
          ...previous,
          ...savedSettings,
        }));

        setReadIds(
          Array.isArray(savedSettings.readNotificationIds)
            ? savedSettings.readNotificationIds
            : updatedReadIds
        );
      } else {
        setReadIds(updatedReadIds);
      }
    } catch (error) {
      console.error(
        "Failed to save notification read status:",
        error
      );
    } finally {
      setSavingReadIds(false);
    }
  };

  // ==========================================
  // LOAD ACTIVITY AND ANNOUNCEMENT NOTIFICATIONS
  // ==========================================

  const loadNotifications = useCallback(async () => {
    try {
      const activityResponse = await getActivityLogs();

      const activities = normalizeArray(activityResponse, [
        "activities",
        "logs",
      ]);

      // IMPORTANT:
      // id       = unique notification ID for read/unread tracking
      // recordId = actual MongoDB Activity _id for fetching details

      const activityNotifications = activities
        .map((activity) => {
          const mongoId = String(
            activity._id || activity.id || ""
          );

          if (!/^[a-fA-F0-9]{24}$/.test(mongoId)) {
            console.warn(
              "Skipping activity with invalid MongoDB ID:",
              activity
            );

            return null;
          }

          return {
            id: `activity-${mongoId}`,
            recordId: mongoId,
            type: "activity",
            title: activity.title || "Activity",
            message:
              activity.message || "A new activity was recorded.",
            timestamp:
              activity.createdAt ||
              activity.created_at ||
              activity.timestamp ||
              new Date().toISOString(),
            action:
              activity.extra?.action ||
              activity.action ||
              activity.type ||
              "",
            original: activity,
          };
        })
        .filter(Boolean);

      // ==========================================
      // LOAD ANNOUNCEMENTS FROM API
      // ==========================================

      let announcementNotifications = [];

      try {
        const announcementResponse = await adminRequest(
          "/admin/announcements"
        );

        const announcements = normalizeArray(
          announcementResponse,
          ["announcements", "data"]
        );

        announcementNotifications = announcements.map(
          (announcement, index) => {
            const announcementId =
              announcement._id ||
              announcement.id ||
              `announcement-${index}`;

            return {
              id: `announcement-${announcementId}`,
              type: "announcement",
              title:
                announcement.title || "New Announcement",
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
            };
          }
        );
      } catch (announcementError) {
        console.error(
          "Failed to load announcements from MongoDB:",
          announcementError
        );
      }

      const combined = [
        ...activityNotifications,
        ...announcementNotifications,
      ];

      combined.sort(
        (a, b) =>
          new Date(b.timestamp).getTime() -
          new Date(a.timestamp).getTime()
      );

      setNotifications(combined);
    } catch (error) {
      console.error("Failed to load notifications:", error);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, [adminRequest]);

  // ==========================================
  // INITIAL LOAD
  // ==========================================

  useEffect(() => {
    loadSettings();
    loadNotifications();

    const handleActivityUpdate = () => {
      loadNotifications();
    };

    const handleAnnouncementUpdate = () => {
      loadNotifications();
    };

    const handleSettingsUpdate = () => {
      loadSettings();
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
    };
  }, [loadSettings, loadNotifications]);

  // ==========================================
  // CLOSE DROPDOWN ON OUTSIDE CLICK
  // ==========================================

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setNotificationOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );
    };
  }, []);

  // ==========================================
  // FILTER NOTIFICATIONS
  // ==========================================

  const visibleNotifications = notifications.filter(
    (notification) => {
      if (!settings.notifications) return false;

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

  // ==========================================
  // UNREAD COUNT
  // ==========================================

  const unreadNotifications = visibleNotifications.filter(
    (notification) => !readIds.includes(notification.id)
  );

  const unreadCount = unreadNotifications.length;

  // ==========================================
  // MARK AS READ
  // ==========================================

  const markAsRead = (notificationId) => {
    if (readIds.includes(notificationId)) return;

    const updatedReadIds = [
      ...new Set([...readIds, notificationId]),
    ].slice(-500);

    setReadIds(updatedReadIds);
    saveReadIds(updatedReadIds);
  };

  // ==========================================
  // MARK ALL AS READ
  // ==========================================

  const markAllAsRead = () => {
    const allIds = visibleNotifications.map(
      (notification) => notification.id
    );

    const updatedReadIds = [
      ...new Set([...readIds, ...allIds]),
    ].slice(-500);

    setReadIds(updatedReadIds);
    saveReadIds(updatedReadIds);
  };

  // ==========================================
  // NOTIFICATION CLICK
  // ==========================================

  const handleNotificationClick = (notification) => {
    // Preserve the notification ID for read/unread tracking.
    markAsRead(notification.id);

    setNotificationOpen(false);

    // Announcements are not stored in the Activity collection.
    if (notification.type === "announcement") {
      navigate("/admin/announcements");
      return;
    }

    // Use the actual MongoDB ID for Activity Details.
    if (!notification.recordId) {
      console.error(
        "MongoDB activity ID is missing:",
        notification
      );

      navigate("/admin/activity");
      return;
    }

    navigate(
      `/admin/notifications/${encodeURIComponent(
        notification.recordId
      )}`,
      {
        state: {
          notification,
        },
      }
    );
  };

  // ==========================================
  // PROFILE CLICK
  // ==========================================

  const handleProfileClick = () => {
    navigate("/admin/settings");
  };

  // ==========================================
  // NOTIFICATION ICON
  // ==========================================

  const getNotificationIcon = (notification) => {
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

  // ==========================================
  // FORMAT TIME
  // ==========================================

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

  // ==========================================
  // UI
  // ==========================================

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 shadow-sm backdrop-blur-xl">
      <div className="flex h-[76px] items-center justify-between px-4 sm:px-6 lg:px-8">

        {/* LEFT */}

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

        {/* RIGHT */}

        <div className="flex items-center gap-2 sm:gap-4">

          {/* NOTIFICATIONS */}

          <div ref={notificationRef} className="relative">
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() =>
                setNotificationOpen((previous) => !previous)
              }
              className={`relative flex h-11 w-11 items-center justify-center rounded-2xl transition ${
                settings.notifications
                  ? "bg-[#F3F8FF] text-[#4773A9] hover:bg-[#E8F5FF]"
                  : "bg-slate-100 text-slate-400"
              }`}
              aria-label="Notifications"
            >
              <FaBell />

              {settings.notifications && unreadCount > 0 && (
                <>
                  <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white" />

                  <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-extrabold text-white shadow-md">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                </>
              )}
            </motion.button>

            {/* DROPDOWN */}

            <AnimatePresence>
              {notificationOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.98 }}
                  transition={{ duration: 0.2 }}
                  className="fixed left-3 right-3 top-[78px] z-50 mx-auto max-w-[400px] max-h-[calc(100dvh-94px)] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl md:absolute md:left-auto md:right-0 md:top-14 md:mx-0 md:w-[340px] md:max-w-none"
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
                                unreadCount > 1 ? "s" : ""
                              }`
                            : "You're all caught up"}
                        </p>
                      </div>

                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllAsRead}
                          disabled={savingReadIds}
                          className="text-xs font-bold text-[#4773A9] hover:underline disabled:opacity-50"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                  </div>

                  {/* CONTENT */}

                  <div className="max-h-[min(420px,calc(100dvh-240px))] overflow-y-auto overscroll-contain">
                    {!settings.notifications ? (
                      <div className="px-6 py-10 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                          <FaBell />
                        </div>

                        <p className="mt-4 text-sm font-bold text-slate-700">
                          Notifications are disabled
                        </p>

                        <p className="mt-1 text-xs leading-5 text-slate-400">
                          Enable notifications from Admin Settings.
                        </p>

                        <button
                          type="button"
                          onClick={() => {
                            setNotificationOpen(false);
                            navigate("/admin/settings");
                          }}
                          className="mt-4 rounded-xl bg-[#E8F5FF] px-4 py-2 text-xs font-bold text-[#4773A9]"
                        >
                          Open Settings
                        </button>
                      </div>
                    ) : loading ? (
                      <div className="px-6 py-10 text-center">
                        <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-[#C6EBFD] border-t-[#4773A9]" />

                        <p className="mt-3 text-xs font-medium text-slate-400">
                          Loading notifications...
                        </p>
                      </div>
                    ) : visibleNotifications.length === 0 ? (
                      <div className="px-6 py-10 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F5FF] text-[#4773A9]">
                          <FaBell />
                        </div>

                        <p className="mt-4 text-sm font-bold text-slate-700">
                          No notifications
                        </p>

                        <p className="mt-1 text-xs leading-5 text-slate-400">
                          New student activity and announcements will appear here.
                        </p>
                      </div>
                    ) : (
                      visibleNotifications.slice(0, 30).map(
                        (notification) => {
                          const isRead = readIds.includes(
                            notification.id
                          );

                          return (
                            <button
                              key={notification.id}
                              type="button"
                              onClick={() =>
                                handleNotificationClick(notification)
                              }
                              className={`flex w-full gap-3 border-b border-slate-100 p-4 text-left transition hover:bg-slate-50 ${
                                !isRead ? "bg-[#F8FBFF]" : "bg-white"
                              }`}
                            >
                              <div
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                  notification.type === "announcement"
                                    ? "bg-[#E8D9FF] text-[#8060A8]"
                                    : "bg-[#E0FFFA] text-[#398C82]"
                                }`}
                              >
                                {getNotificationIcon(notification)}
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
                                  {formatTime(notification.timestamp)}
                                </p>
                              </div>
                            </button>
                          );
                        }
                      )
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

          {/* ADMIN PROFILE */}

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
                {admin?.email || "admin@spendwise.com"}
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
