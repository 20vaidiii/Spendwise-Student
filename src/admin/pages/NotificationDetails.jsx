
import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";

import {
  FaArrowLeft,
  FaBell,
  FaBullhorn,
  FaHistory,
  FaUserGraduate,
  FaEnvelope,
  FaCalendarAlt,
  FaClock,
  FaWallet,
  FaSignInAlt,
  FaSignOutAlt,
  FaUserPlus,
  FaDatabase,
  FaExternalLinkAlt,
  FaSpinner,
  FaExclamationCircle,
} from "react-icons/fa";

const API_URL = "/api";

const NotificationDetails = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();

  const [activity, setActivity] = useState(
    location.state?.notification?.original || null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ==========================================
  // FETCH ACTIVITY DIRECTLY FROM MONGODB
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    const fetchActivity = async () => {
      try {
        setLoading(true);
        setError("");

        const token = sessionStorage.getItem(
          "spendwise_admin_token"
        );

        if (!token) {
          throw new Error("Admin session expired. Please log in again.");
        }

        const response = await fetch(
          `${API_URL}/admin/activity-logs/${encodeURIComponent(id)}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load activity details."
          );
        }

        if (!data.activity) {
          throw new Error("Activity record was not found.");
        }

        setActivity(data.activity);
      } catch (err) {
        if (err.name === "AbortError") return;

        console.error("Notification details error:", err);
        setError(err.message || "Unable to load notification details.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    if (!id) {
      setError("Notification ID is missing.");
      setLoading(false);
      return () => controller.abort();
    }

    fetchActivity();

    return () => controller.abort();
  }, [id]);

  // ==========================================
  // FORMAT DATE AND TIME
  // ==========================================

  const formatDate = (value) => {
    if (!value) return "Not available";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Not available";
    }

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const formatTime = (value) => {
    if (!value) return "Not available";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Not available";
    }

    return date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  // ==========================================
  // ANNOUNCEMENT OR ACTIVITY
  // ==========================================

  const notification = location.state?.notification;

  const isAnnouncement =
    notification?.type === "announcement" ||
    activity?.type === "announcement";

  // ==========================================
  // ACTIVITY ACTION
  // ==========================================

  const activityAction =
    activity?.extra?.action ||
    activity?.action ||
    activity?.type ||
    notification?.action ||
    "";

  const getActionIcon = () => {
    if (isAnnouncement) return <FaBullhorn />;

    switch (activityAction) {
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

  const getActionLabel = () => {
    if (isAnnouncement) return "Announcement";

    const labels = {
      login: "Student Login",
      logout: "Student Logout",
      register: "Student Registration",
      expense_added: "Expense Added",
      expense_deleted: "Expense Deleted",
    };

    return labels[activityAction] || activityAction || "General Activity";
  };

  // ==========================================
  // STUDENT INFORMATION
  // ==========================================

  const student = useMemo(() => {
    const user = activity?.user || activity?.student || {};
    const extra = activity?.extra || {};

    return {
      name:
        activity?.studentName ||
        user.name ||
        activity?.userName ||
        activity?.student_name ||
        extra.userName ||
        extra.studentName ||
        "",

      email:
        activity?.email ||
        user.email ||
        activity?.userEmail ||
        activity?.studentEmail ||
        extra.email ||
        extra.userEmail ||
        "",

      id:
        activity?.studentId?._id ||
        activity?.studentId ||
        user._id ||
        user.id ||
        activity?.userId ||
        extra.userId ||
        extra.studentId ||
        "",
    };
  }, [activity]);

  // ==========================================
  // ADDITIONAL ACTIVITY DETAILS
  // ==========================================

  const details = useMemo(() => {
    const extra = activity?.extra;

    if (
      extra &&
      typeof extra === "object" &&
      !Array.isArray(extra)
    ) {
      return extra;
    }

    return {};
  }, [activity]);

  // ==========================================
  // TIMESTAMP
  // ==========================================

  const timestamp =
    activity?.createdAt ||
    activity?.created_at ||
    activity?.timestamp ||
    notification?.timestamp;

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (loading) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4">
        <FaSpinner className="animate-spin text-4xl text-[#4773A9]" />

        <h2 className="text-lg font-extrabold text-slate-700">
          Loading Notification Details
        </h2>

        <p className="text-sm text-slate-400">
          Fetching activity information from MongoDB...
        </p>
      </div>
    );
  }

  // ==========================================
  // ERROR SCREEN
  // ==========================================

  if (error || !activity) {
    return (
      <div className="min-h-[70vh] px-4 py-10">
        <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-3xl text-red-500">
            <FaExclamationCircle />
          </div>

          <h2 className="mt-5 text-xl font-extrabold text-slate-800">
            Notification Not Available
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            {error || "This activity record could not be found."}
          </p>

          <button
            type="button"
            onClick={() => navigate("/admin/activity")}
            className="mt-6 rounded-xl bg-[#4773A9] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#365F91]"
          >
            Go to Activity Logs
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // MAIN UI
  // ==========================================

  return (
    <div className="min-h-screen space-y-6 pb-10">

      {/* HEADER */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50"
            aria-label="Go back"
          >
            <FaArrowLeft />
          </button>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#7AACEB]">
              Admin Panel
            </p>

            <h1 className="text-xl font-extrabold text-slate-800 sm:text-2xl">
              Notification Details
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            navigate(
              isAnnouncement
                ? "/admin/announcements"
                : "/admin/activity"
            )
          }
          className="flex items-center justify-center gap-2 rounded-xl bg-[#F3F8FF] px-4 py-3 text-sm font-bold text-[#4773A9] transition hover:bg-[#E8F5FF]"
        >
          <FaHistory />
          {isAnnouncement ? "View Announcements" : "View Activity Logs"}
        </button>
      </div>

      {/* MAIN NOTIFICATION CARD */}

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
      >
        {/* CARD HEADER */}

        <div className="border-b border-slate-100 bg-gradient-to-r from-[#F3F8FF] via-white to-[#FFF7FA] p-5 sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div
              className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-2xl shadow-sm ${
                isAnnouncement
                  ? "bg-[#E8D9FF] text-[#8060A8]"
                  : "bg-[#E0FFFA] text-[#398C82]"
              }`}
            >
              {getActionIcon()}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider ${
                    isAnnouncement
                      ? "bg-[#E8D9FF] text-[#8060A8]"
                      : "bg-[#E0FFFA] text-[#398C82]"
                  }`}
                >
                  {getActionLabel()}
                </span>

                <span className="rounded-full bg-white px-3 py-1 text-[10px] font-bold text-slate-400 ring-1 ring-slate-200">
                  Notification ID: {id}
                </span>
              </div>

              <h2 className="mt-4 break-words text-xl font-extrabold leading-snug text-slate-800 sm:text-2xl">
                {activity.title || "Notification"}
              </h2>

              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-500">
                {activity.message || "No message available."}
              </p>
            </div>
          </div>
        </div>

        {/* DATE AND TIME */}

        <div className="grid gap-4 border-b border-slate-100 p-5 sm:grid-cols-2 sm:p-7">
          <div className="flex items-center gap-3 rounded-2xl bg-[#F8FBFF] p-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F5FF] text-[#4773A9]">
              <FaCalendarAlt />
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-400">
                Activity Date
              </p>

              <p className="mt-1 text-sm font-extrabold text-slate-700">
                {formatDate(timestamp)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl bg-[#F8FBFF] p-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E0FFFA] text-[#398C82]">
              <FaClock />
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-400">
                Activity Time
              </p>

              <p className="mt-1 text-sm font-extrabold text-slate-700">
                {formatTime(timestamp)}
              </p>
            </div>
          </div>
        </div>

        {/* STUDENT INFORMATION */}

        {!isAnnouncement && (
          <div className="border-b border-slate-100 p-5 sm:p-7">
            <div className="mb-5 flex items-center gap-2">
              <FaUserGraduate className="text-[#4773A9]" />

              <h3 className="font-extrabold text-slate-800">
                Student Information
              </h3>
            </div>

            {student.name || student.email || student.id ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {student.name && (
                  <div className="rounded-2xl border border-slate-100 p-4">
                    <p className="text-xs font-semibold text-slate-400">
                      Student Name
                    </p>

                    <p className="mt-2 break-words text-sm font-bold text-slate-700">
                      {student.name}
                    </p>
                  </div>
                )}

                {student.email && (
                  <div className="rounded-2xl border border-slate-100 p-4">
                    <p className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                      <FaEnvelope />
                      Email Address
                    </p>

                    <p className="mt-2 break-all text-sm font-bold text-slate-700">
                      {student.email}
                    </p>
                  </div>
                )}

                {student.id && (
                  <div className="rounded-2xl border border-slate-100 p-4 sm:col-span-2">
                    <p className="text-xs font-semibold text-slate-400">
                      Student ID
                    </p>

                    <p className="mt-2 break-all font-mono text-xs font-bold text-slate-700">
                      {String(student.id)}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-2xl bg-slate-50 p-5 text-sm text-slate-400">
                Student information was not included in this activity record.
              </div>
            )}

            {student.id && (
              <button
                type="button"
                onClick={() =>
                  navigate(`/admin/students/${student.id}`)
                }
                className="mt-4 flex items-center gap-2 rounded-xl bg-[#E8F5FF] px-4 py-3 text-xs font-bold text-[#4773A9] transition hover:bg-[#D9EDFF]"
              >
                View Student Profile
                <FaExternalLinkAlt />
              </button>
            )}
          </div>
        )}

        {/* COMPLETE ACTIVITY DATA */}

        <div className="p-5 sm:p-7">
          <div className="mb-5 flex items-center gap-2">
            <FaDatabase className="text-[#4773A9]" />

            <h3 className="font-extrabold text-slate-800">
              Complete Activity Information
            </h3>
          </div>

          <div className="space-y-3">
            {Object.keys(details).length > 0 ? (
              Object.entries(details).map(([key, value]) => (
                <div
                  key={key}
                  className="grid gap-2 rounded-2xl border border-slate-100 p-4 sm:grid-cols-[180px_1fr]"
                >
                  <p className="break-words text-xs font-bold capitalize text-slate-400">
                    {key.replace(/([A-Z])/g, " $1").replace(/_/g, " ")}
                  </p>

                  <p className="break-all text-sm font-semibold text-slate-700">
                    {typeof value === "object" && value !== null
                      ? JSON.stringify(value, null, 2)
                      : String(value ?? "—")}
                  </p>
                </div>
              ))
            ) : (
              <div className="rounded-2xl bg-slate-50 p-5 text-sm text-slate-400">
                No additional activity data was recorded.
              </div>
            )}
          </div>

          {/* ORIGINAL MONGODB RECORD */}

          <details className="mt-6 overflow-hidden rounded-2xl border border-slate-200">
            <summary className="cursor-pointer bg-slate-50 px-5 py-4 text-sm font-bold text-slate-600 transition hover:bg-slate-100">
              View Complete Original Record
            </summary>

            <pre className="max-h-[450px] overflow-auto whitespace-pre-wrap break-words bg-white p-5 text-xs leading-6 text-slate-600">
              {JSON.stringify(activity, null, 2)}
            </pre>
          </details>
        </div>
      </motion.div>

      {/* BOTTOM BUTTONS */}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-600 shadow-sm transition hover:bg-slate-50"
        >
          <FaArrowLeft />
          Back
        </button>

        <button
          type="button"
          onClick={() => navigate("/admin/activity")}
          className="flex items-center gap-2 rounded-xl bg-[#4773A9] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#365F91]"
        >
          <FaHistory />
          All Activity Logs
        </button>
      </div>
    </div>
  );
};

export default NotificationDetails;
