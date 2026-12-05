
import { useEffect, useState } from "react";
const feedbackRequest = async (url, options = {}) => {
    const token = localStorage.getItem("spendwise_token");
  
    if (!token) {
      throw new Error("Please login again.");
    }
  
    const response = await fetch(`/api${url}`, {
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
        data.message || "Unable to complete request."
      );
    }
  
    return data;
  };
import { motion } from "framer-motion";
import {
  FaStar,
  FaRegStar,
  FaCommentDots,
  FaPaperPlane,
  FaHeart,
  FaCheckCircle,
  FaLightbulb,
} from "react-icons/fa";

import { useAuth } from "../../context/AuthContext";

const ratingLabels = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very Good",
  5: "Excellent",
};

const Feedback = () => {
  const { user } = useAuth();

  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [category, setCategory] = useState("Overall Experience");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
const [hasExistingFeedback, setHasExistingFeedback] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    if (!rating) {
      setError("Please select a star rating.");
      return;
    }

    if (!feedback.trim()) {
      setError("Please write your feedback.");
      return;
    }

    setIsSubmitting(true);

    try {
        const data = await feedbackRequest("/feedback", {
            method: "PUT",
            body: JSON.stringify({
              rating,
              category,
              message: feedback.trim(),
            }),
          });
          
          setHasExistingFeedback(true);
          setSubmitted(true);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    const loadFeedback = async () => {
      try {
        setError("");
  
        const data = await feedbackRequest("/feedback");
  
        if (data.feedback) {
          setRating(data.feedback.rating || 0);
          setCategory(
            data.feedback.category || "Overall Experience"
          );
          setFeedback(data.feedback.message || "");
          setHasExistingFeedback(true);
        }
      } catch (err) {
        setError(err.message || "Unable to load feedback.");
      } finally {
        setIsLoading(false);
      }
    };
  
    loadFeedback();
  }, []);

  const resetFeedback = () => {
    setSubmitted(false);
    setHoverRating(0);
    setError("");
  };

  return (
    <div className="min-h-screen space-y-7 bg-[#F8FBFF] p-4 md:p-7">

      {/* PAGE HEADER */}

      <div>
        <p className="mb-2 text-sm font-semibold text-[#7AACEB]">
          YOUR VOICE MATTERS
        </p>

        <h1 className="text-3xl font-extrabold text-[#374151]">
          Share Your Feedback
          <span className="text-[#EF99B4]">.</span>
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          Help us make SpendWise better with your valuable suggestions.
        </p>
      </div>

      {/* HERO CARD */}

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#DCEEFF] via-[#E0FFFA] to-[#FCE2DA] p-7 md:p-10"
      >
        <div className="relative z-10 max-w-xl">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#EF99B4] shadow-sm">
            <FaHeart size={22} />
          </div>

          <h2 className="text-2xl font-extrabold text-[#374151] md:text-3xl">
            Every opinion makes a difference!
          </h2>

          <p className="mt-3 text-sm leading-6 text-gray-600">
            Your experience matters to us. Tell us what you love,
            what can be improved, and how we can make your
            financial journey easier.
          </p>
        </div>

        <FaCommentDots className="absolute -bottom-5 right-5 text-8xl text-white/50 md:right-12 md:text-9xl" />
      </motion.div>

      {/* FEEDBACK FORM */}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="mx-auto max-w-3xl rounded-3xl border border-[#DCEBFF] bg-white p-6 shadow-sm md:p-9"
      >

{isLoading ? (
  <div className="py-16 text-center">
    <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#DCEBFF] border-t-[#7AACEB]" />
    <p className="mt-4 text-sm font-medium text-gray-500">
      Loading your feedback...
    </p>
  </div>
) : submitted ? (
          <div className="py-10 text-center">

            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-[#E0FFFA] text-[#4CAFA5]">
              <FaCheckCircle size={42} />
            </div>

            <h2 className="text-2xl font-extrabold text-gray-800">
              Thank You!
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-gray-500">
              Your feedback has been received. We appreciate
              you taking the time to help improve SpendWise.
            </p>

            <button
              type="button"
              onClick={resetFeedback}
              className="mt-7 rounded-xl bg-[#7AACEB] px-6 py-3 font-semibold text-white transition hover:bg-[#6399E0]"
            >
              Edit Your Feedback
            </button>

          </div>
        ) : (
          <form onSubmit={handleSubmit}>

            {/* STUDENT DETAILS */}

            <div className="mb-7 rounded-2xl bg-[#F8FBFF] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                Feedback from
              </p>

              <p className="mt-2 font-bold text-gray-800">
                {user?.name || "Student"}
              </p>

              <p className="mt-1 text-sm text-gray-500">
                {user?.email || ""}
              </p>
            </div>

            {/* STAR RATING */}

            <div className="mb-8">
              <h2 className="text-lg font-bold text-gray-800">
                How would you rate SpendWise?
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Select your experience from 1 to 5 stars.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = star <= (hoverRating || rating);

                  return (
                    <motion.button
                      key={star}
                      type="button"
                      whileHover={{ scale: 1.15 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      aria-label={`Rate ${star} stars`}
                      className="text-3xl transition-colors"
                    >
                      {active ? (
                        <FaStar className="text-[#F5B942]" />
                      ) : (
                        <FaRegStar className="text-gray-300" />
                      )}
                    </motion.button>
                  );
                })}

                {rating > 0 && (
                  <span className="ml-2 font-bold text-[#7AACEB]">
                    {ratingLabels[rating]}
                  </span>
                )}
              </div>
            </div>

            {/* CATEGORY */}

            <div className="mb-7">
              <label className="mb-2 block text-sm font-bold text-gray-700">
                What is your feedback about?
              </label>

              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#7AACEB] focus:ring-2 focus:ring-[#7AACEB]/20"
              >
                <option>Overall Experience</option>
                <option>Dashboard</option>
                <option>Expense Tracking</option>
                <option>Receipt Scanner</option>
                <option>Goals and Savings</option>
                <option>Reports</option>
                <option>Design and Navigation</option>
                <option>Other</option>
              </select>
            </div>

            {/* FEEDBACK MESSAGE */}

            <div className="mb-7">
              <label className="mb-2 block text-sm font-bold text-gray-700">
                Tell us more about your experience
              </label>

              <textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                rows={5}
                maxLength={1000}
                placeholder="Share your thoughts, suggestions or ideas..."
                className="w-full resize-none rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#7AACEB] focus:ring-2 focus:ring-[#7AACEB]/20"
              />

              <p className="mt-2 text-right text-xs text-gray-400">
                {feedback.length}/1000 characters
              </p>
            </div>

            {/* SUGGESTION */}

            <div className="mb-7 flex gap-3 rounded-xl border border-[#C6EBFD] bg-[#F8FCFF] p-4">
              <FaLightbulb className="mt-1 shrink-0 text-[#7AACEB]" />

              <p className="text-xs leading-5 text-gray-500">
                Your honest feedback helps us improve features
                and create a better experience for every student.
              </p>
            </div>

            {/* ERROR */}

            {error && (
              <p className="mb-5 rounded-xl bg-red-50 p-3 text-sm text-red-600">
                {error}
              </p>
            )}

            {/* SUBMIT */}

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-[#7AACEB] to-[#6399E0] px-6 py-4 font-bold text-white shadow-md transition hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FaPaperPlane />

              {isSubmitting ? "Submitting..." : "Submit Feedback"}
            </button>

          </form>
        )}

      </motion.div>

      <p className="pb-4 text-center text-xs text-gray-400">
        Made with <span className="text-[#EF99B4]">♥</span> for
        better student financial management.
      </p>

    </div>
  );
};

export default Feedback;
