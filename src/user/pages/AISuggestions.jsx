
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  FaArrowLeft,
  FaLightbulb,
  FaRobot,
  FaSpinner,
  FaMagic,
  FaSyncAlt,
  FaPaperPlane,
  FaLeaf,
} from "react-icons/fa";

const AISuggestions = () => {
  const navigate = useNavigate();

  const [suggestions, setSuggestions] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const generateSuggestions = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("spendwise_token");

      if (!token) {
        throw new Error("Session expired. Please login again.");
      }

      const response = await fetch("/api/ai/suggestions", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to generate suggestions."
        );
      }

      setSuggestions(data.suggestions);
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
          className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#E0FFFA] via-[#C6EBFD] to-[#7AACEB] p-7 shadow-lg sm:p-10"
        >
          <div className="relative z-10 flex items-center justify-between gap-5">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/40 px-4 py-2 text-xs font-bold text-[#347E78]">
                <FaMagic />
                PERSONALIZED AI TIPS
              </div>

              <h1 className="text-3xl font-extrabold text-[#24476B] sm:text-4xl">
                Smart Suggestions
              </h1>

              <p className="mt-3 max-w-lg text-sm leading-6 text-[#315D83]">
                Discover simple money habits that can make a big
                difference in your financial journey.
              </p>
            </div>

            <motion.div
              animate={{ y: [0, -7, 0], rotate: [0, 5, 0] }}
              transition={{ duration: 3, repeat: Infinity }}
              className="hidden h-24 w-24 shrink-0 items-center justify-center rounded-3xl bg-white/40 text-5xl text-[#299C88] shadow-inner sm:flex"
            >
              <FaLightbulb />
            </motion.div>
          </div>

          <div className="absolute -bottom-16 -right-10 h-44 w-44 rounded-full bg-white/20 blur-2xl" />
        </motion.div>

        {/* GENERATE SUGGESTIONS */}

        <div className="rounded-3xl border border-[#DCEFEA] bg-white p-6 text-center shadow-sm sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E0FFFA] text-2xl text-[#299C88]">
            <FaLeaf />
          </div>

          <h2 className="mt-4 text-xl font-extrabold text-[#24476B]">
            Let's Make Your Money Smarter!
          </h2>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
            Get practical financial ideas based on your spending
            and savings activity.
          </p>

          <button
            onClick={generateSuggestions}
            disabled={loading}
            className="mx-auto mt-5 flex items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-[#299C88] to-[#7AACEB] px-7 py-3.5 text-sm font-bold text-white shadow-md transition hover:-translate-y-1 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <FaSpinner className="animate-spin" />
                Preparing your tips...
              </>
            ) : (
              <>
                {suggestions ? <FaSyncAlt /> : <FaMagic />}
                {suggestions ? "Refresh My Tips" : "Get My Suggestions"}
              </>
            )}
          </button>

          {error && (
            <p className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-600">
              {error}
            </p>
          )}
        </div>

        {/* SINGLE AI MESSAGE */}

        {suggestions && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="overflow-hidden rounded-[28px] border border-[#DCEFEA] bg-white shadow-md"
          >
            {/* AI HEADER */}

            <div className="flex items-center gap-3 border-b border-[#E1F2ED] bg-gradient-to-r from-[#E0FFFA] to-[#EAF4FF] p-5 sm:p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-2xl text-[#299C88] shadow-sm">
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
                Tips ready
              </span>
            </div>

            {/* AI RESPONSE */}

            <div className="p-5 sm:p-8">
              <div className="mb-5 flex items-center gap-2">
                <span className="text-2xl">🌱</span>
                <h3 className="text-lg font-extrabold text-[#24476B]">
                  A few ideas for you!
                </h3>
              </div>

              <div className="rounded-2xl rounded-tl-sm bg-[#F5FFFC] p-5 sm:p-7">
                <div className="whitespace-pre-line break-words text-[15px] leading-8 text-[#45566B] sm:text-base sm:leading-8">
                  {suggestions
                    .replace(/\*\*/g, "")
                    .replace(/^#{1,6}\s*/gm, "")
                    .trim()}
                </div>
              </div>

              {/* FRIENDLY FOOTER */}

              <div className="mt-6 rounded-2xl bg-gradient-to-r from-[#E0FFFA] to-[#EAF4FF] p-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/70 text-xl text-[#299C88]">
                    <FaLeaf />
                  </div>

                  <div>
                    <h4 className="font-extrabold text-[#347E78]">
                      One step at a time!
                    </h4>

                    <p className="mt-1 text-sm leading-6 text-[#5C8882]">
                      You don't have to change everything today.
                      Start with one small habit and keep growing.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => navigate("/ai-assistant/chat")}
                  className="mt-4 flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#477EBB] shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  Ask AI for more ideas
                  <FaPaperPlane />
                </button>
              </div>
            </div>
          </motion.div>
        )}

        <p className="pb-3 text-center text-xs text-gray-400">
          Better money habits begin with small steps. 💚
        </p>

      </div>
    </div>
  );
};

export default AISuggestions;
