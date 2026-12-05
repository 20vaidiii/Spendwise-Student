
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  motion,
  AnimatePresence,
} from "framer-motion";

import {
  FaStar,
  FaSearch,
  FaSyncAlt,
  FaComments,
  FaUsers,
  FaFilter,
  FaRegStar,
  FaTimes,
  FaEnvelope,
  FaCalendarAlt,
  FaEye,
  FaTrashAlt,
  FaExclamationTriangle,
} from "react-icons/fa";

const API_URL = "/api";
const ADMIN_TOKEN_KEY = "spendwise_admin_token";

const formatDate = (date) => {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "Not available";
  }

  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const AdminFeedback = () => {
  const [feedbacks, setFeedbacks] = useState([]);
  const [totalFeedback, setTotalFeedback] = useState(0);
  const [averageRating, setAverageRating] = useState(0);

  const [ratingCounts, setRatingCounts] = useState({
    5: 0,
    4: 0,
    3: 0,
    2: 0,
    1: 0,
  });

  const [search, setSearch] = useState("");
  const [ratingFilter, setRatingFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [selectedFeedback, setSelectedFeedback] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // ==========================================
  // FETCH FEEDBACK
  // ==========================================

  const fetchFeedback = useCallback(async (isRefresh = false) => {
    try {
      setError("");

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const token = sessionStorage.getItem(ADMIN_TOKEN_KEY);

      if (!token) {
        throw new Error(
          "Admin session expired. Please login again."
        );
      }

      const response = await fetch(
        `${API_URL}/admin/feedback`,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json().catch(() => ({}));

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem(ADMIN_TOKEN_KEY);
        sessionStorage.removeItem(
          "spendwise_admin_current_user"
        );

        throw new Error(
          "Admin session expired. Please login again."
        );
      }

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || "Unable to fetch feedback."
        );
      }

      setFeedbacks(data.feedbacks || []);
      setTotalFeedback(data.totalFeedback || 0);
      setAverageRating(Number(data.averageRating || 0));

      setRatingCounts(
        data.ratingCounts || {
          5: 0,
          4: 0,
          3: 0,
          2: 0,
          1: 0,
        }
      );
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchFeedback();
  }, [fetchFeedback]);

  // ==========================================
  // DELETE SINGLE FEEDBACK
  // ==========================================

  const handleDeleteFeedback = async () => {
    if (!deleteTarget?._id) return;

    const id = deleteTarget._id;

    try {
      setDeletingId(id);
      setError("");
      setSuccess("");

      const token = sessionStorage.getItem(ADMIN_TOKEN_KEY);

      if (!token) {
        throw new Error(
          "Admin session expired. Please login again."
        );
      }

      const response = await fetch(
        `${API_URL}/admin/feedback/${encodeURIComponent(id)}`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json().catch(() => ({}));

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem(ADMIN_TOKEN_KEY);
        sessionStorage.removeItem(
          "spendwise_admin_current_user"
        );

        throw new Error(
          "Admin session expired. Please login again."
        );
      }

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || "Unable to delete feedback."
        );
      }

      // Remove only selected feedback
      setFeedbacks((previous) =>
        previous.filter(
          (item) => String(item._id) !== String(id)
        )
      );

      setSelectedFeedback((previous) =>
        previous && String(previous._id) === String(id)
          ? null
          : previous
      );

      setDeleteTarget(null);
      setSuccess("Feedback deleted successfully.");

      // Refresh backend statistics
      await fetchFeedback(true);

    } catch (err) {
      setError(err.message || "Unable to delete feedback.");
      setDeleteTarget(null);
    } finally {
      setDeletingId(null);
    }
  };

  // ==========================================
  // FILTER FEEDBACK
  // ==========================================

  const filteredFeedbacks = useMemo(() => {
    return feedbacks.filter((item) => {
      const student = item.userId || {};

      const searchText = [
        student.name,
        student.email,
        item.message,
        item.category,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchText.includes(
        search.toLowerCase()
      );

      const matchesRating =
        ratingFilter === "all" ||
        Number(item.rating) === Number(ratingFilter);

      return matchesSearch && matchesRating;
    });
  }, [feedbacks, search, ratingFilter]);

  // ==========================================
  // STAT CARD
  // ==========================================

  const StatCard = ({
    title,
    value,
    subtitle,
    icon: Icon,
  }) => (
    <div className="rounded-3xl border border-[#E5EEFA] bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">
            {title}
          </p>

          <h3 className="mt-2 text-3xl font-extrabold text-[#203A60]">
            {value}
          </h3>

          <p className="mt-1 text-xs text-gray-400">
            {subtitle}
          </p>
        </div>

        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF4FF] text-xl text-[#4773A9]">
          <Icon />
        </div>
      </div>
    </div>
  );

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="min-h-screen space-y-7 bg-[#F7FAFF] p-4 md:p-7">

      {/* HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#7AACEB]">
            Student Experience
          </p>

          <h1 className="mt-2 text-3xl font-extrabold text-[#203A60]">
            Feedback & Reviews
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Read and manage feedback submitted by students.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchFeedback(true)}
          disabled={refreshing}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#4773A9] px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#365E91] disabled:opacity-60"
        >
          <FaSyncAlt
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* ERROR */}

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-600">
          {error}
        </div>
      )}

      {/* SUCCESS */}

      {success && (
        <div className="flex items-center justify-between rounded-2xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-700">
          {success}

          <button
            type="button"
            onClick={() => setSuccess("")}
            aria-label="Dismiss success message"
          >
            <FaTimes />
          </button>
        </div>
      )}

      {/* STATISTICS */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

        <StatCard
          title="Total Feedback"
          value={totalFeedback}
          subtitle="Submitted by students"
          icon={FaComments}
        />

        <StatCard
          title="Average Rating"
          value={`${averageRating.toFixed(1)} / 5`}
          subtitle="Overall student satisfaction"
          icon={FaStar}
        />

        <StatCard
          title="Students Reviewed"
          value={feedbacks.length}
          subtitle="Feedback submissions"
          icon={FaUsers}
        />

      </div>

      {/* RATING DISTRIBUTION */}

      <div className="rounded-3xl border border-[#E5EEFA] bg-white p-6 shadow-sm">

        <h2 className="text-lg font-extrabold text-[#203A60]">
          Rating Distribution
        </h2>

        <p className="mt-1 text-sm text-gray-400">
          Breakdown of student ratings
        </p>

        <div className="mt-6 space-y-4">

          {[5, 4, 3, 2, 1].map((star) => {
            const count = ratingCounts[star] || 0;

            const percentage =
              totalFeedback > 0
                ? (count / totalFeedback) * 100
                : 0;

            return (
              <div
                key={star}
                className="flex items-center gap-3"
              >
                <div className="flex w-12 shrink-0 items-center gap-1 text-sm font-bold text-gray-600">
                  {star}
                  <FaStar className="text-amber-400" />
                </div>

                <div className="h-3 flex-1 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#7AACEB] to-[#C6EBFD] transition-all duration-500"
                    style={{
                      width: `${percentage}%`,
                    }}
                  />
                </div>

                <span className="w-10 text-right text-xs font-semibold text-gray-500">
                  {count}
                </span>
              </div>
            );
          })}

        </div>
      </div>

      {/* FEEDBACK LIST */}

      <div className="overflow-hidden rounded-3xl border border-[#E5EEFA] bg-white shadow-sm">

        <div className="border-b border-gray-100 p-5 md:p-6">

          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">

            <div>
              <h2 className="text-xl font-extrabold text-[#203A60]">
                Student Reviews
              </h2>

              <p className="mt-1 text-sm text-gray-400">
                {filteredFeedbacks.length} feedback entries found
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">

              {/* SEARCH */}

              <div className="relative">
                <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search student or feedback..."
                  className="w-full rounded-xl border border-gray-200 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-[#7AACEB] sm:w-72"
                />
              </div>

              {/* RATING FILTER */}

              <div className="relative">
                <FaFilter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />

                <select
                  value={ratingFilter}
                  onChange={(e) =>
                    setRatingFilter(e.target.value)
                  }
                  className="w-full appearance-none rounded-xl border border-gray-200 bg-white py-3 pl-9 pr-8 text-sm outline-none focus:border-[#7AACEB] sm:w-40"
                >
                  <option value="all">All Ratings</option>

                  {[5, 4, 3, 2, 1].map((star) => (
                    <option key={star} value={star}>
                      {star} Stars
                    </option>
                  ))}
                </select>
              </div>

            </div>
          </div>
        </div>

        {/* LOADING / EMPTY / FEEDBACK */}

        {loading ? (
          <div className="py-20 text-center">

            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#DCEBFF] border-t-[#4773A9]" />

            <p className="mt-4 text-sm text-gray-500">
              Loading student feedback...
            </p>

          </div>
        ) : filteredFeedbacks.length === 0 ? (

          <div className="px-5 py-20 text-center">

            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EAF4FF] text-2xl text-[#7AACEB]">
              <FaRegStar />
            </div>

            <h3 className="mt-5 text-lg font-bold text-[#203A60]">
              No feedback found
            </h3>

            <p className="mt-2 text-sm text-gray-400">
              {feedbacks.length === 0
                ? "Student feedback will appear here after submission."
                : "Try changing your search or rating filter."}
            </p>

          </div>
        ) : (

          <div className="divide-y divide-gray-100">

            {filteredFeedbacks.map((item, index) => {
              const student = item.userId || {};

              return (
                <motion.div
                  key={item._id || index}
                  initial={{
                    opacity: 0,
                    y: 12,
                  }}
                  animate={{
                    opacity: 1,
                    y: 0,
                  }}
                  transition={{
                    delay: Math.min(index * 0.04, 0.3),
                  }}
                  className="p-5 transition hover:bg-[#F8FAFF] md:p-6"
                >

                  <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">

                    <div className="flex min-w-0 items-start gap-3">

                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#C6EBFD] to-[#E0FFFA] text-lg font-extrabold text-[#4773A9]">
                        {(student.name || "S")
                          .charAt(0)
                          .toUpperCase()}
                      </div>

                      <div className="min-w-0">

                        <h3 className="truncate font-bold text-[#203A60]">
                          {student.name || "Unknown Student"}
                        </h3>

                        <p className="mt-1 break-all text-xs text-gray-400">
                          {student.email || "Email unavailable"}
                        </p>

                        <p className="mt-2 text-xs font-medium text-gray-400">
                          {formatDate(item.createdAt)}
                        </p>

                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-start gap-2 md:items-end">

                      <div className="flex items-center gap-1">

                        {[1, 2, 3, 4, 5].map((star) => (
                          <FaStar
                            key={star}
                            className={
                              star <= item.rating
                                ? "text-amber-400"
                                : "text-gray-200"
                            }
                          />
                        ))}

                        <span className="ml-2 text-sm font-bold text-[#203A60]">
                          {item.rating}/5
                        </span>

                      </div>

                      <span className="rounded-full bg-[#EAF4FF] px-3 py-1 text-xs font-semibold text-[#4773A9]">
                        {item.category || "Overall Experience"}
                      </span>

                    </div>
                  </div>

                  <div className="mt-5 rounded-2xl bg-[#F7FAFF] p-4">

                    <p className="whitespace-pre-wrap break-words text-sm leading-7 text-gray-600">
                      {item.message || "No written feedback provided."}
                    </p>

                    {/* EYE AND DUSTBIN ICONS */}

                    <div className="mt-4 flex items-center justify-end gap-3">

                      <button
                        type="button"
                        onClick={() => setSelectedFeedback(item)}
                        title="View Feedback Details"
                        aria-label="View feedback details"
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#C6EBFD] bg-[#EAF4FF] text-[#4773A9] transition hover:bg-[#C6EBFD] hover:scale-105"
                      >
                        <FaEye className="text-base" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setError("");
                          setDeleteTarget(item);
                        }}
                        disabled={!!deletingId}
                        title="Delete Feedback"
                        aria-label="Delete feedback"
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-500 transition hover:bg-red-100 hover:scale-105 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <FaTrashAlt className="text-base" />
                      </button>

                    </div>
                  </div>

                </motion.div>
              );
            })}

          </div>
        )}
      </div>

      {/* FULL FEEDBACK DETAIL POPUP */}

      <AnimatePresence>
        {selectedFeedback && (
          <motion.div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#14243D]/60 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedFeedback(null)}
          >

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="feedback-detail-title"
              initial={{
                opacity: 0,
                scale: 0.92,
                y: 25,
              }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
              }}
              exit={{
                opacity: 0,
                scale: 0.92,
                y: 25,
              }}
              transition={{
                type: "spring",
                stiffness: 260,
                damping: 25,
              }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[28px] bg-white shadow-2xl"
            >

              <div className="relative overflow-hidden bg-gradient-to-br from-[#203A60] via-[#365E91] to-[#4773A9] p-6 text-white md:p-8">

                <div className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-white/10" />

                <div className="relative flex items-start justify-between gap-4">

                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C6EBFD]">
                      Student Experience
                    </p>

                    <h2
                      id="feedback-detail-title"
                      className="mt-2 text-2xl font-extrabold"
                    >
                      Feedback Details
                    </h2>

                    <p className="mt-2 text-sm text-white/65">
                      Complete student review
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedFeedback(null)}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
                    aria-label="Close feedback details"
                  >
                    <FaTimes />
                  </button>

                </div>
              </div>

              <div className="space-y-6 p-6 md:p-8">

                {/* STUDENT DETAILS */}

                <div className="flex flex-col gap-4 rounded-2xl border border-[#E5EEFA] bg-[#F7FAFF] p-5 sm:flex-row sm:items-center">

                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#C6EBFD] to-[#E0FFFA] text-2xl font-extrabold text-[#4773A9]">
                    {(selectedFeedback.userId?.name || "S")
                      .charAt(0)
                      .toUpperCase()}
                  </div>

                  <div className="min-w-0 flex-1">

                    <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                      Submitted By
                    </p>

                    <h3 className="mt-1 break-words text-xl font-extrabold text-[#203A60]">
                      {selectedFeedback.userId?.name ||
                        "Unknown Student"}
                    </h3>

                    <div className="mt-2 flex items-start gap-2 text-sm text-gray-500">
                      <FaEnvelope className="mt-1 shrink-0 text-[#7AACEB]" />

                      <span className="break-all">
                        {selectedFeedback.userId?.email ||
                          "Email unavailable"}
                      </span>
                    </div>

                  </div>
                </div>

                {/* RATING */}

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                    Student Rating
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-3">

                    <div className="flex items-center gap-1 text-2xl">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <FaStar
                          key={star}
                          className={
                            star <= selectedFeedback.rating
                              ? "text-amber-400"
                              : "text-gray-200"
                          }
                        />
                      ))}
                    </div>

                    <span className="text-lg font-extrabold text-[#203A60]">
                      {selectedFeedback.rating}/5
                    </span>

                  </div>
                </div>

                {/* CATEGORY */}

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                    Feedback Category
                  </p>

                  <div className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[#EAF4FF] px-4 py-3 text-sm font-bold text-[#4773A9]">
                    <FaComments />

                    {selectedFeedback.category ||
                      "Overall Experience"}
                  </div>
                </div>

                {/* MESSAGE */}

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                    Student's Message
                  </p>

                  <div className="mt-3 min-h-32 rounded-2xl border border-[#DCEBFF] bg-[#F7FAFF] p-5">

                    <p className="whitespace-pre-wrap break-words text-sm leading-8 text-[#42546B]">
                      {selectedFeedback.message ||
                        "No written feedback provided."}
                    </p>

                  </div>
                </div>

                {/* DATE */}

                <div className="flex items-start gap-3 rounded-2xl border border-[#E5EEFA] p-4">

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF4FF] text-[#4773A9]">
                    <FaCalendarAlt />
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                      Submitted On
                    </p>

                    <p className="mt-1 text-sm font-bold text-[#203A60]">
                      {formatDate(selectedFeedback.createdAt)}
                    </p>
                  </div>

                </div>

                <button
                  type="button"
                  onClick={() => setSelectedFeedback(null)}
                  className="w-full rounded-xl bg-[#4773A9] px-5 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-[#365E91]"
                >
                  Close Feedback Details
                </button>

              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* DELETE CONFIRMATION POPUP */}

      <AnimatePresence>
        {deleteTarget && (
          <motion.div
            className="fixed inset-0 z-[120] flex items-center justify-center bg-[#14243D]/70 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              if (!deletingId) {
                setDeleteTarget(null);
              }
            }}
          >

            <motion.div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="delete-feedback-title"
              initial={{
                opacity: 0,
                scale: 0.9,
                y: 20,
              }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
              }}
              exit={{
                opacity: 0,
                scale: 0.9,
                y: 20,
              }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-[28px] bg-white p-7 shadow-2xl"
            >

              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-2xl text-red-500">
                <FaExclamationTriangle />
              </div>

              <h2
                id="delete-feedback-title"
                className="mt-5 text-center text-xl font-extrabold text-[#203A60]"
              >
                Delete Feedback?
              </h2>

              <p className="mt-3 text-center text-sm leading-7 text-gray-500">
                Are you sure you want to delete the feedback submitted by{" "}
                <span className="font-bold text-[#203A60]">
                  {deleteTarget.userId?.name || "this student"}
                </span>
                ?
              </p>

              <p className="mt-2 text-center text-xs text-red-500">
                This action cannot be undone.
              </p>

              <div className="mt-7 flex gap-3">

                <button
                  type="button"
                  disabled={!!deletingId}
                  onClick={() => setDeleteTarget(null)}
                  className="flex-1 rounded-xl border border-gray-200 px-4 py-3 text-sm font-bold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={!!deletingId}
                  onClick={handleDeleteFeedback}
                  className="flex-1 rounded-xl bg-red-500 px-4 py-3 text-sm font-bold text-white shadow-md transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {deletingId ? "Deleting..." : "Yes, Delete"}
                </button>

              </div>

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default AdminFeedback;
