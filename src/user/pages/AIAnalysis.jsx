
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  FaArrowLeft,
  FaChartLine,
  FaRobot,
  FaSpinner,
  FaSyncAlt,
  FaLightbulb,
  FaPaperPlane,
} from "react-icons/fa";

const AIAnalysis = () => {
  const navigate = useNavigate();

  const [analysis, setAnalysis] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const generateAnalysis = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("spendwise_token");

      if (!token) {
        throw new Error("Session expired. Please login again.");
      }

      const response = await fetch("/api/ai/analysis", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to generate spending analysis."
        );
      }

      setAnalysis(data.analysis);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7FAFF] px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-6">

        {/* BACK BUTTON */}

        <button
          onClick={() => navigate("/ai-assistant")}
          className="flex items-center gap-2 text-sm font-bold text-[#477EBB] transition hover:-translate-x-1"
        >
          <FaArrowLeft />
          Back to SpendWise AI
        </button>

        {/* HERO */}

        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#7AACEB] to-[#C6EBFD] p-7 shadow-lg sm:p-10"
        >
          <div className="relative z-10 flex items-center justify-between gap-5">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/30 px-4 py-2 text-xs font-bold text-[#315B83]">
                <FaChartLine />
                YOUR MONEY, SMARTER
              </div>

              <h1 className="text-3xl font-extrabold text-[#24476B] sm:text-4xl">
                Spending Analysis
              </h1>

              <p className="mt-3 max-w-lg text-sm leading-6 text-[#315D83]">
                Let's understand your money habits and find ways to make
                your money work better.
              </p>
            </div>

            <motion.div
              animate={{ y: [0, -7, 0], rotate: [0, 5, 0] }}
              transition={{ duration: 3, repeat: Infinity }}
              className="hidden h-24 w-24 shrink-0 items-center justify-center rounded-3xl bg-white/30 text-5xl text-white shadow-inner sm:flex"
            >
              <FaChartLine />
            </motion.div>
          </div>

          <div className="absolute -bottom-16 -right-10 h-44 w-44 rounded-full bg-white/20 blur-2xl" />
        </motion.div>

        {/* GENERATE BUTTON */}

        <div className="flex flex-col items-center rounded-3xl border border-[#E1EDFA] bg-white p-6 text-center shadow-sm sm:p-8">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF4FF] text-2xl text-[#7AACEB]">
            <FaRobot />
          </div>

          <h2 className="mt-4 text-xl font-extrabold text-[#24476B]">
            Your Personal Financial Coach
          </h2>

          <p className="mt-2 max-w-md text-sm leading-6 text-gray-500">
            Get a simple, personalized explanation of your spending.
            No complicated financial terms!
          </p>

          <button
            onClick={generateAnalysis}
            disabled={loading}
            className="mt-5 flex items-center gap-3 rounded-xl bg-gradient-to-r from-[#7AACEB] to-[#8BC6ED] px-7 py-3.5 text-sm font-bold text-white shadow-md transition hover:-translate-y-1 hover:shadow-lg disabled:opacity-60"
          >
            {loading ? (
              <>
                <FaSpinner className="animate-spin" />
                Preparing your insights...
              </>
            ) : (
              <>
                <FaChartLine />
                {analysis ? "Refresh My Analysis" : "Analyze My Spending"}
              </>
            )}
          </button>

          {error && (
            <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </p>
          )}
        </div>

        {/* SINGLE AI CONVERSATION CARD */}

        {analysis && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="overflow-hidden rounded-[28px] border border-[#DCEBFA] bg-white shadow-md"
          >
            {/* AI HEADER */}

            <div className="flex items-center gap-3 border-b border-[#EAF1F9] bg-gradient-to-r from-[#EAF4FF] to-[#E0FFFA] p-5 sm:p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-2xl text-[#477EBB] shadow-sm">
                <FaRobot />
              </div>

              <div className="flex-1">
                <h3 className="font-extrabold text-[#24476B]">
                  SpendWise AI
                </h3>
                <p className="mt-1 text-xs text-[#6B8EAD]">
                  Your personal money coach
                </p>
              </div>

              <span className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#299C88]">
                <FaLightbulb className="mr-1 inline" />
                Insight ready
              </span>
            </div>

            {/* AI MESSAGE */}

            <div className="p-5 sm:p-8">

              <div className="mb-5 flex items-center gap-2">
                <span className="text-2xl">👋</span>
                <h3 className="text-lg font-extrabold text-[#24476B]">
                  Here's what I noticed!
                </h3>
              </div>

              <div className="rounded-2xl rounded-tl-sm bg-[#F7FAFF] p-5 sm:p-7">
                <div className="whitespace-pre-line break-words text-[15px] leading-8 text-[#45566B] sm:text-base sm:leading-8">
                  {analysis
                    .replace(/\*\*/g, "")
                    .replace(/^#{1,6}\s*/gm, "")
                    .trim()}
                </div>
              </div>

              {/* FRIENDLY FOOTER */}

              <div className="mt-6 flex flex-col gap-4 rounded-2xl bg-gradient-to-r from-[#FCE2DA] to-[#FFF5EF] p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/70 text-xl text-[#D47F91]">
                    <FaLightbulb />
                  </div>

                  <div>
                    <h4 className="font-extrabold text-[#8D5963]">
                      Want to know more?
                    </h4>
                    <p className="mt-1 text-xs text-[#9B7277]">
                      Ask AI about your financial habits.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => navigate("/ai-assistant/chat")}
                  className="flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#477EBB] shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  Ask SpendWise AI
                  <FaPaperPlane />
                </button>
              </div>
            </div>
          </motion.div>
        )}

        <p className="pb-3 text-center text-xs text-gray-400">
          Small steps today can build better financial habits tomorrow. 💙
        </p>

      </div>
    </div>
  );
};

export default AIAnalysis;
