
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  FaBell,
  FaCheck,
  FaEye,
  FaEyeSlash,
  FaLock,
  FaSave,
  FaShieldAlt,
  FaUserShield,
  FaHistory,
  FaTrash,
  FaRedo,
  FaCog,
  FaCompressAlt,
} from "react-icons/fa";

import { useAdminAuth } from "../context/AdminAuthContext";
import {
  getActivityLogs,
  clearActivityLogs,
} from "../../utils/activityLogger";

const API_URL = "/api";

const DEFAULT_SETTINGS = {
  notifications: true,
  activityNotifications: true,
  announcementNotifications: true,
  compactMode: false,
};

// ==========================================
// PASSWORD INPUT
// ==========================================

const PasswordInput = ({
  label,
  value,
  onChange,
  placeholder,
}) => {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="space-y-2">
      <label className="text-sm font-semibold text-gray-700">
        {label}
      </label>

      <div className="relative">
        <input
          type={showPassword ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 pr-12 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
        />

        <button
          type="button"
          onClick={() => setShowPassword((prev) => !prev)}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 transition hover:text-blue-600"
        >
          {showPassword ? <FaEyeSlash /> : <FaEye />}
        </button>
      </div>
    </div>
  );
};

// ==========================================
// SETTING TOGGLE
// ==========================================

const SettingToggle = ({
  title,
  description,
  checked,
  onChange,
  icon,
  disabled,
}) => {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-gray-100 bg-white p-4 transition hover:border-blue-100 hover:shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          {icon}
        </div>

        <div>
          <h4 className="text-sm font-bold text-gray-800">
            {title}
          </h4>

          <p className="mt-1 text-xs text-gray-500">
            {description}
          </p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition ${
          checked ? "bg-blue-600" : "bg-gray-300"
        } disabled:cursor-wait disabled:opacity-60`}
      >
        <span
          className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${
            checked ? "left-6" : "left-1"
          }`}
        />
      </button>
    </div>
  );
};

// ==========================================
// MAIN ADMIN SETTINGS
// ==========================================

const AdminSettings = () => {
  const { admin, changeAdminPassword } = useAdminAuth();

  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [originalSettings, setOriginalSettings] = useState(DEFAULT_SETTINGS);

  const [isLoadingSettings, setIsLoadingSettings] = useState(true);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isResettingSettings, setIsResettingSettings] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  const [activityCount, setActivityCount] = useState(0);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isClearingActivity, setIsClearingActivity] = useState(false);

  // ==========================================
  // MESSAGE HELPER
  // ==========================================

  const showMessage = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  // ==========================================
  // GET ADMIN TOKEN
  // ==========================================

  const getAdminToken = () => {
    return sessionStorage.getItem("spendwise_admin_token");
  };

  // ==========================================
  // API HEADERS
  // ==========================================

  const getHeaders = () => {
    const token = getAdminToken();

    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };
  };

  // ==========================================
  // LOAD SETTINGS FROM MONGODB
  // ==========================================

  const loadSettings = async () => {
    setIsLoadingSettings(true);

    try {
      const token = getAdminToken();

      if (!token) {
        throw new Error("Admin session not found. Please log in again.");
      }

      const response = await fetch(`${API_URL}/admin/settings`, {
        method: "GET",
        headers: getHeaders(),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load admin settings."
        );
      }

      const loadedSettings = {
        ...DEFAULT_SETTINGS,
        ...(data.settings || {}),
      };

      setSettings(loadedSettings);
      setOriginalSettings(loadedSettings);
    } catch (error) {
      console.error("Load admin settings error:", error);

      showMessage(
        error.message || "Unable to load settings.",
        "error"
      );
    } finally {
      setIsLoadingSettings(false);
    }
  };

  // ==========================================
  // LOAD ACTIVITY COUNT
  // ==========================================

  const updateActivityCount = async () => {
    try {
      const logs = await getActivityLogs();

      if (Array.isArray(logs)) {
        setActivityCount(logs.length);
      } else if (Array.isArray(logs?.activities)) {
        setActivityCount(logs.activities.length);
      } else if (Array.isArray(logs?.logs)) {
        setActivityCount(logs.logs.length);
      } else {
        setActivityCount(0);
      }
    } catch (error) {
      console.error("Activity count error:", error);
    }
  };

  // ==========================================
  // INITIAL LOAD
  // ==========================================

  useEffect(() => {
    loadSettings();
    updateActivityCount();

    const handleActivityUpdate = () => {
      updateActivityCount();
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
  }, []);

  // ==========================================
  // SAVE INDIVIDUAL SETTING TO MONGODB
  // ==========================================

  const handleSettingChange = async (key, value) => {
    if (isSavingSettings || isLoadingSettings || isResettingSettings) {
      return;
    }

    const previousSettings = { ...settings };

    // Update the UI immediately
    setSettings((prev) => ({
      ...prev,
      [key]: value,
    }));

    setIsSavingSettings(true);
    setMessage("");

    try {
      const token = getAdminToken();

      if (!token) {
        throw new Error("Admin session not found. Please log in again.");
      }

      const response = await fetch(`${API_URL}/admin/settings`, {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify({
          [key]: value,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to save setting."
        );
      }

      const savedSettings = {
        ...DEFAULT_SETTINGS,
        ...(data.settings || {}),
      };

      setSettings(savedSettings);
      setOriginalSettings(savedSettings);

      window.dispatchEvent(
        new Event("spendwise-admin-settings-updated")
      );

      showMessage("Setting saved successfully!", "success");
    } catch (error) {
      console.error("Setting update error:", error);

      // Restore previous value if saving fails
      setSettings(previousSettings);

      showMessage(
        error.message || "Unable to save setting.",
        "error"
      );
    } finally {
      setIsSavingSettings(false);
    }
  };

  // ==========================================
  // SAVE SETTINGS TO MONGODB
  // ==========================================

  const handleSaveSettings = async () => {
    if (isSavingSettings || isResettingSettings) return;

    setIsSavingSettings(true);
    setMessage("");

    try {
      const token = getAdminToken();

      if (!token) {
        throw new Error("Admin session not found. Please log in again.");
      }

      const response = await fetch(`${API_URL}/admin/settings`, {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify(settings),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to save settings."
        );
      }

      const savedSettings = {
        ...DEFAULT_SETTINGS,
        ...(data.settings || settings),
      };

      setSettings(savedSettings);
      setOriginalSettings(savedSettings);

      window.dispatchEvent(
        new Event("spendwise-admin-settings-updated")
      );

      showMessage("Admin settings saved successfully!", "success");
    } catch (error) {
      console.error("Save admin settings error:", error);

      showMessage(
        error.message || "Unable to save settings.",
        "error"
      );
    } finally {
      setIsSavingSettings(false);
    }
  };

  // ==========================================
  // RESET SETTINGS IN MONGODB
  // ==========================================

  const handleResetSettings = async () => {
    if (isSavingSettings || isResettingSettings) return;

    setIsResettingSettings(true);
    setMessage("");

    try {
      const token = getAdminToken();

      if (!token) {
        throw new Error("Admin session not found. Please log in again.");
      }

      const response = await fetch(`${API_URL}/admin/settings`, {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify(DEFAULT_SETTINGS),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to reset settings."
        );
      }

      const resetSettings = {
        ...DEFAULT_SETTINGS,
        ...(data.settings || {}),
      };

      setSettings(resetSettings);
      setOriginalSettings(resetSettings);

      window.dispatchEvent(
        new Event("spendwise-admin-settings-updated")
      );

      showMessage("Settings restored to default successfully!", "success");
    } catch (error) {
      console.error("Reset settings error:", error);

      showMessage(
        error.message || "Unable to reset settings.",
        "error"
      );
    } finally {
      setIsResettingSettings(false);
    }
  };

  // ==========================================
  // CHANGE ADMIN PASSWORD
  // ==========================================

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setMessage("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      showMessage("Please fill all password fields.", "error");
      return;
    }

    if (newPassword.length < 8) {
      showMessage(
        "New password must contain at least 8 characters.",
        "error"
      );
      return;
    }

    if (currentPassword === newPassword) {
      showMessage(
        "New password must be different from current password.",
        "error"
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      showMessage("New passwords do not match.", "error");
      return;
    }

    setIsChangingPassword(true);

    try {
      const result = await changeAdminPassword(
        currentPassword,
        newPassword
      );

      if (!result?.success) {
        throw new Error(
          result?.message || "Unable to change password."
        );
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      showMessage("Admin password changed successfully!", "success");
    } catch (error) {
      console.error("Change password error:", error);

      showMessage(
        error.message || "Unable to change password.",
        "error"
      );
    } finally {
      setIsChangingPassword(false);
    }
  };

  // ==========================================
  // CLEAR ACTIVITY LOGS
  // ==========================================

  const handleClearActivity = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to clear all activity logs? This action cannot be undone."
    );

    if (!confirmed) return;

    setIsClearingActivity(true);
    setMessage("");

    try {
      await clearActivityLogs();

      await updateActivityCount();

      showMessage("Activity logs cleared successfully!", "success");

      window.dispatchEvent(
        new Event("spendwise-activity-updated")
      );
    } catch (error) {
      console.error("Clear activity logs error:", error);

      showMessage(
        error.message || "Unable to clear activity logs.",
        "error"
      );
    } finally {
      setIsClearingActivity(false);
    }
  };

  // ==========================================
  // CHECK UNSAVED CHANGES
  // ==========================================

  const hasChanges =
    JSON.stringify(settings) !== JSON.stringify(originalSettings);

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="min-h-screen space-y-7 bg-[#f8faff] p-4 md:p-7">

      {/* HEADER */}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#477fce] via-[#679ce0] to-[#83b8eb] p-6 text-white shadow-lg md:p-8"
      >
        <div className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/10" />
        <div className="absolute -bottom-20 right-32 h-48 w-48 rounded-full bg-white/10" />

        <div className="relative z-10 flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div>
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 text-2xl">
              <FaCog />
            </div>

            <h1 className="text-2xl font-extrabold md:text-3xl">
              Admin Settings
            </h1>

            <p className="mt-2 text-sm text-blue-50">
              Manage your admin profile, security and preferences.
            </p>
          </div>

          <div className="rounded-2xl border border-white/20 bg-white/15 p-4 backdrop-blur-md">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20 text-xl">
                <FaUserShield />
              </div>

              <div>
                <p className="font-bold">
                  {admin?.name || "Administrator"}
                </p>

                <p className="text-xs text-blue-50">
                  {admin?.email || "Admin Account"}
                </p>

                <span className="mt-1 inline-block rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                  Administrator
                </span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* MESSAGE */}

      {message && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex items-center gap-3 rounded-xl border p-4 text-sm font-medium ${
            messageType === "success"
              ? "border-green-200 bg-green-50 text-green-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {messageType === "success" ? <FaCheck /> : <FaShieldAlt />}
          {message}
        </motion.div>
      )}

      {/* PROFILE */}

      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm md:p-7"
      >
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <FaUserShield />
          </div>

          <div>
            <h2 className="font-bold text-gray-800">
              Admin Profile
            </h2>

            <p className="text-xs text-gray-500">
              Your administrator account information
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl bg-gray-50 p-4">
            <p className="text-xs font-medium text-gray-400">
              ADMIN NAME
            </p>

            <p className="mt-2 font-bold text-gray-800">
              {admin?.name || "Not available"}
            </p>
          </div>

          <div className="rounded-xl bg-gray-50 p-4">
            <p className="text-xs font-medium text-gray-400">
              EMAIL ADDRESS
            </p>

            <p className="mt-2 break-all font-bold text-gray-800">
              {admin?.email || "Not available"}
            </p>
          </div>
        </div>
      </motion.section>

      {/* PASSWORD */}

      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm md:p-7"
      >
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-pink-50 text-pink-500">
            <FaLock />
          </div>

          <div>
            <h2 className="font-bold text-gray-800">
              Change Password
            </h2>

            <p className="text-xs text-gray-500">
              Keep your administrator account secure
            </p>
          </div>
        </div>

        <form
          onSubmit={handleChangePassword}
          className="space-y-5"
        >
          <div className="grid gap-5 md:grid-cols-2">
            <PasswordInput
              label="Current Password"
              value={currentPassword}
              onChange={setCurrentPassword}
              placeholder="Enter current password"
            />

            <PasswordInput
              label="New Password"
              value={newPassword}
              onChange={setNewPassword}
              placeholder="Enter new password"
            />

            <PasswordInput
              label="Confirm New Password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              placeholder="Confirm new password"
            />
          </div>

          <button
            type="submit"
            disabled={isChangingPassword}
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#477fce] to-[#78a9e8] px-6 py-3 text-sm font-bold text-white shadow-md transition hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
          >
            <FaLock />

            {isChangingPassword
              ? "Changing Password..."
              : "Update Password"}
          </button>
        </form>
      </motion.section>

      {/* PREFERENCES */}

      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm md:p-7"
      >
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-500">
            <FaBell />
          </div>

          <div>
            <h2 className="font-bold text-gray-800">
              Application Preferences
            </h2>

            <p className="text-xs text-gray-500">
              Manage your admin dashboard preferences
            </p>
          </div>
        </div>

        {isLoadingSettings ? (
          <div className="flex items-center justify-center gap-3 py-12 text-sm text-gray-500">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
            Loading settings from database...
          </div>
        ) : (
          <div className="space-y-4">
            <SettingToggle
              title="All Notifications"
              description="Enable or disable all admin notifications"
              checked={settings.notifications}
              onChange={(value) =>
                handleSettingChange("notifications", value)
              }
              icon={<FaBell />}
              disabled={isSavingSettings || isResettingSettings}
            />

            <SettingToggle
              title="Activity Notifications"
              description="Receive notifications about user activities"
              checked={settings.activityNotifications}
              onChange={(value) =>
                handleSettingChange("activityNotifications", value)
              }
              icon={<FaHistory />}
              disabled={isSavingSettings || isResettingSettings}
            />

            <SettingToggle
              title="Announcement Notifications"
              description="Receive notifications about announcements"
              checked={settings.announcementNotifications}
              onChange={(value) =>
                handleSettingChange("announcementNotifications", value)
              }
              icon={<FaBell />}
              disabled={isSavingSettings || isResettingSettings}
            />

            <SettingToggle
              title="Compact Mode"
              description="Use a more compact admin dashboard layout"
              checked={settings.compactMode}
              onChange={(value) =>
                handleSettingChange("compactMode", value)
              }
              icon={<FaCompressAlt />}
              disabled={isSavingSettings || isResettingSettings}
            />
          </div>
        )}

        <p className="mt-4 text-xs text-gray-400">
          Each preference is automatically saved to MongoDB when changed.
        </p>
      </motion.section>

      {/* ACTIVITY LOGS */}

      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm md:p-7"
      >
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-orange-500">
              <FaHistory />
            </div>

            <div>
              <h2 className="font-bold text-gray-800">
                Activity Logs
              </h2>

              <p className="text-xs text-gray-500">
                Manage recorded application activities
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 px-5 py-3 text-center">
              <p className="text-2xl font-extrabold text-blue-600">
                {activityCount}
              </p>

              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                Total Logs
              </p>
            </div>

            <button
              type="button"
              onClick={handleClearActivity}
              disabled={isClearingActivity}
              className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
            >
              <FaTrash />

              {isClearingActivity ? "Clearing..." : "Clear Logs"}
            </button>
          </div>
        </div>
      </motion.section>

      {/* BOTTOM ACTIONS */}

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col justify-between gap-4 rounded-3xl border border-gray-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center md:p-6"
      >
        <div>
          <h3 className="font-bold text-gray-800">
            Settings Management
          </h3>

          <p className="mt-1 text-xs text-gray-500">
            Your preferences are stored securely in MongoDB.
          </p>

          {hasChanges && (
            <p className="mt-2 text-xs font-semibold text-orange-500">
              You have unsaved changes.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={handleResetSettings}
            disabled={
              isLoadingSettings ||
              isResettingSettings ||
              isSavingSettings
            }
            className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-5 py-3 text-sm font-bold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
          >
            <FaRedo />

            {isResettingSettings ? "Resetting..." : "Reset Settings"}
          </button>

          <button
            type="button"
            onClick={handleSaveSettings}
            disabled={
              isLoadingSettings ||
              isSavingSettings ||
              isResettingSettings ||
              !hasChanges
            }
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#477fce] to-[#78a9e8] px-6 py-3 text-sm font-bold text-white shadow-md transition hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FaSave />

            {isSavingSettings ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default AdminSettings;
