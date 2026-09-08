import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  FaUserShield,
  FaEnvelope,
  FaLock,
  FaBell,
  FaBullhorn,
  FaHistory,
  FaSave,
  FaUndo,
  FaTrash,
  FaCheckCircle,
  FaEye,
  FaEyeSlash,
  FaShieldAlt,
} from "react-icons/fa";

import { useAdminAuth } from "../context/AdminAuthContext";
import {
  getActivityLogs,
  clearActivityLogs,
} from "../../utils/activityLogger";

const SETTINGS_KEY = "spendwise_admin_settings";

const DEFAULT_SETTINGS = {
  notifications: true,
  activityNotifications: true,
  announcementNotifications: true,
  compactMode: false,
};

const AdminSettings = () => {
  const { admin, changeAdminPassword } = useAdminAuth();

  /* ===============================
      STATE
  =============================== */

  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrentPassword, setShowCurrentPassword] =
    useState(false);

  const [showNewPassword, setShowNewPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");

  const [activityCount, setActivityCount] = useState(0);

  /* ===============================
      LOAD SETTINGS
  =============================== */

  useEffect(() => {
    try {
      const savedSettings = localStorage.getItem(SETTINGS_KEY);

      if (savedSettings) {
        const parsedSettings = JSON.parse(savedSettings);

        setSettings({
          ...DEFAULT_SETTINGS,
          ...parsedSettings,
        });
      }
    } catch (error) {
      console.error(
        "Failed to load admin settings:",
        error
      );
    }

    updateActivityCount();

    const handleActivityUpdate = () => {
      updateActivityCount();
    };

    window.addEventListener(
      "spendwise-activity-updated",
      handleActivityUpdate
    );

    window.addEventListener(
      "storage",
      handleActivityUpdate
    );

    return () => {
      window.removeEventListener(
        "spendwise-activity-updated",
        handleActivityUpdate
      );

      window.removeEventListener(
        "storage",
        handleActivityUpdate
      );
    };
  }, []);

  /* ===============================
      ACTIVITY COUNT
  =============================== */

  const updateActivityCount = () => {
    const logs = getActivityLogs();
    setActivityCount(logs.length);
  };

  /* ===============================
      SHOW MESSAGE
  =============================== */

  const showMessage = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);

    setTimeout(() => {
      setMessage("");
      setMessageType("");
    }, 3500);
  };

  /* ===============================
      SETTINGS CHANGE
  =============================== */

  const handleSettingChange = (key) => {
    setSettings((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  /* ===============================
      SAVE SETTINGS
  =============================== */

  const handleSaveSettings = () => {
    try {
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify(settings)
      );

      window.dispatchEvent(
        new CustomEvent(
          "spendwise-admin-settings-updated"
        )
      );

      showMessage(
        "Admin settings saved successfully.",
        "success"
      );
    } catch (error) {
      console.error(
        "Failed to save settings:",
        error
      );

      showMessage(
        "Failed to save settings.",
        "error"
      );
    }
  };

  /* ===============================
      RESET SETTINGS
  =============================== */

  const handleResetSettings = () => {
    const confirmed = window.confirm(
      "Reset all admin settings to their default values?"
    );

    if (!confirmed) return;

    setSettings(DEFAULT_SETTINGS);

    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify(DEFAULT_SETTINGS)
    );

    window.dispatchEvent(
      new CustomEvent(
        "spendwise-admin-settings-updated"
      )
    );

    showMessage(
      "Admin settings have been reset.",
      "success"
    );
  };

  /* ===============================
      CHANGE PASSWORD
  =============================== */

  const handleChangePassword = (event) => {
    event.preventDefault();

    if (!currentPassword || !newPassword || !confirmPassword) {
      showMessage(
        "Please fill in all password fields.",
        "error"
      );
      return;
    }

    if (newPassword.length < 6) {
      showMessage(
        "New password must contain at least 6 characters.",
        "error"
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      showMessage(
        "New password and confirm password do not match.",
        "error"
      );
      return;
    }

    const result = changeAdminPassword(
      currentPassword,
      newPassword
    );

    if (!result.success) {
      showMessage(result.message, "error");
      return;
    }

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");

    showMessage(
      "Admin password changed successfully.",
      "success"
    );
  };

  /* ===============================
      CLEAR ACTIVITY
  =============================== */

  const handleClearActivity = () => {
    const confirmed = window.confirm(
      "Are you sure you want to clear all activity logs?"
    );

    if (!confirmed) return;

    clearActivityLogs();

    updateActivityCount();

    showMessage(
      "All activity logs have been cleared.",
      "success"
    );
  };

  /* ===============================
      PASSWORD INPUT
  =============================== */

  const PasswordInput = ({
    value,
    onChange,
    placeholder,
    show,
    setShow,
  }) => {
    return (
      <div className="relative">
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 pr-12 text-sm text-slate-700 outline-none transition focus:border-[#7AACEB] focus:ring-4 focus:ring-[#7AACEB]/10"
        />

        <button
          type="button"
          onClick={() => setShow((prev) => !prev)}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-[#4773A9]"
        >
          {show ? <FaEyeSlash /> : <FaEye />}
        </button>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">

      {/* ===============================
          HEADER
      =============================== */}

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#182B49] via-[#203A60] to-[#315782] p-6 shadow-xl sm:p-8"
      >
        <div className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-[#C6EBFD]/10 blur-3xl" />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-3 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
                <FaShieldAlt className="text-xl text-[#C6EBFD]" />
              </div>

              <span className="rounded-full bg-emerald-400/10 px-3 py-1 text-xs font-bold text-emerald-300">
                Administrator
              </span>
            </div>

            <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
              Admin Settings
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-white/60">
              Manage your administrator account, password,
              notifications and activity preferences.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/10 px-5 py-4 backdrop-blur-md">
            <p className="text-xs font-medium text-white/45">
              Logged in as
            </p>

            <p className="mt-1 text-sm font-bold text-white">
              {admin?.name || "SpendWise Admin"}
            </p>

            <p className="mt-1 text-xs text-white/50">
              {admin?.email || "admin@spendwise.com"}
            </p>
          </div>
        </div>
      </motion.div>

      {/* ===============================
          MESSAGE
      =============================== */}

      {message && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold ${
            messageType === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          <FaCheckCircle />
          {message}
        </motion.div>
      )}

      {/* ===============================
          PROFILE
      =============================== */}

      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm sm:p-7"
      >
        <div className="mb-6">
          <h2 className="text-lg font-extrabold text-slate-800">
            Administrator Profile
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Your current administrator account information.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">

          <div className="flex items-center gap-4 rounded-2xl bg-[#F8FBFF] p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E8F5FF] text-[#4773A9]">
              <FaUserShield />
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-400">
                Name
              </p>

              <p className="mt-1 font-bold text-slate-700">
                {admin?.name || "SpendWise Admin"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl bg-[#F8FBFF] p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E0FFFA] text-[#398C82]">
              <FaEnvelope />
            </div>

            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-400">
                Email
              </p>

              <p className="mt-1 truncate font-bold text-slate-700">
                {admin?.email || "admin@spendwise.com"}
              </p>
            </div>
          </div>

        </div>
      </motion.section>

      {/* ===============================
          PASSWORD
      =============================== */}

      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm sm:p-7"
      >
        <div className="mb-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FCE2DA] text-[#C66C75]">
              <FaLock />
            </div>

            <div>
              <h2 className="text-lg font-extrabold text-slate-800">
                Change Password
              </h2>

              <p className="text-sm text-slate-400">
                Update your administrator login password.
              </p>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleChangePassword}
          className="grid gap-5 md:grid-cols-3"
        >
          <div>
            <label className="mb-2 block text-xs font-bold text-slate-600">
              Current Password
            </label>

            <PasswordInput
              value={currentPassword}
              onChange={(e) =>
                setCurrentPassword(e.target.value)
              }
              placeholder="Current password"
              show={showCurrentPassword}
              setShow={setShowCurrentPassword}
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold text-slate-600">
              New Password
            </label>

            <PasswordInput
              value={newPassword}
              onChange={(e) =>
                setNewPassword(e.target.value)
              }
              placeholder="New password"
              show={showNewPassword}
              setShow={setShowNewPassword}
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold text-slate-600">
              Confirm Password
            </label>

            <PasswordInput
              value={confirmPassword}
              onChange={(e) =>
                setConfirmPassword(e.target.value)
              }
              placeholder="Confirm password"
              show={showConfirmPassword}
              setShow={setShowConfirmPassword}
            />
          </div>

          <div className="md:col-span-3">
            <motion.button
              type="submit"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#4773A9] to-[#7AACEB] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#7AACEB]/20"
            >
              <FaLock />
              Change Password
            </motion.button>
          </div>
        </form>
      </motion.section>

      {/* ===============================
          NOTIFICATIONS
      =============================== */}

      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm sm:p-7"
      >
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E8D9FF] text-[#8060A8]">
              <FaBell />
            </div>

            <div>
              <h2 className="text-lg font-extrabold text-slate-800">
                Notifications
              </h2>

              <p className="text-sm text-slate-400">
                Control what appears in your admin notification center.
              </p>
            </div>
          </div>

          <div className="rounded-full bg-[#F3F8FF] px-4 py-2 text-xs font-bold text-[#4773A9]">
            {activityCount} activity records
          </div>
        </div>

        <div className="space-y-3">

          {/* MASTER */}

          <SettingToggle
            icon={FaBell}
            title="Enable Notifications"
            description="Show notifications in the admin navbar."
            enabled={settings.notifications}
            onClick={() =>
              handleSettingChange("notifications")
            }
          />

          {/* ACTIVITY */}

          <SettingToggle
            icon={FaHistory}
            title="Activity Notifications"
            description="Show student login, logout and financial activity."
            enabled={settings.activityNotifications}
            onClick={() =>
              handleSettingChange(
                "activityNotifications"
              )
            }
          />

          {/* ANNOUNCEMENTS */}

          <SettingToggle
            icon={FaBullhorn}
            title="Announcement Notifications"
            description="Show new announcements in the notification center."
            enabled={settings.announcementNotifications}
            onClick={() =>
              handleSettingChange(
                "announcementNotifications"
              )
            }
          />

        </div>
      </motion.section>

      {/* ===============================
          ACTIVITY MANAGEMENT
      =============================== */}

      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm sm:p-7"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E0FFFA] text-[#398C82]">
              <FaHistory />
            </div>

            <div>
              <h2 className="text-lg font-extrabold text-slate-800">
                Activity Log Management
              </h2>

              <p className="text-sm text-slate-400">
                There are currently{" "}
                <span className="font-bold text-slate-600">
                  {activityCount}
                </span>{" "}
                stored activity records.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClearActivity}
            className="flex items-center justify-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-5 py-3 text-sm font-bold text-red-600 transition hover:bg-red-100"
          >
            <FaTrash />
            Clear Activity Logs
          </button>

        </div>
      </motion.section>

      {/* ===============================
          BOTTOM ACTIONS
      =============================== */}

      <div className="flex flex-col-reverse gap-3 pb-5 sm:flex-row sm:justify-end">

        <button
          type="button"
          onClick={handleResetSettings}
          className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
        >
          <FaUndo />
          Reset Settings
        </button>

        <motion.button
          type="button"
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleSaveSettings}
          className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#4773A9] to-[#7AACEB] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-[#7AACEB]/20"
        >
          <FaSave />
          Save Settings
        </motion.button>

      </div>
    </div>
  );
};

/* ===============================
    TOGGLE COMPONENT
=============================== */

const SettingToggle = ({
  icon: Icon,
  title,
  description,
  enabled,
  onClick,
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-left transition hover:border-[#C6EBFD] hover:bg-[#F8FBFF]"
    >
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[#4773A9] shadow-sm">
        <Icon />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-slate-700">
          {title}
        </p>

        <p className="mt-1 text-xs leading-5 text-slate-400">
          {description}
        </p>
      </div>

      <div
        className={`relative h-7 w-12 shrink-0 rounded-full p-1 transition ${
          enabled
            ? "bg-[#7AACEB]"
            : "bg-slate-300"
        }`}
      >
        <motion.div
          animate={{
            x: enabled ? 20 : 0,
          }}
          className="h-5 w-5 rounded-full bg-white shadow-sm"
        />
      </div>
    </button>
  );
};

export default AdminSettings;