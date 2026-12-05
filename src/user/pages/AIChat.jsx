
import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  FaArrowLeft,
  FaRobot,
  FaPaperPlane,
  FaSpinner,
  FaTrash,
  FaMagic,
  FaLeaf,
} from "react-icons/fa";

const suggestedQuestions = [
  "How can I save more money?",
  "How can I reduce my expenses?",
  "Analyze my spending habits.",
  "Give me some financial tips.",
];

const AIChat = () => {
  const navigate = useNavigate();
  const bottomRef = useRef(null);

  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async (e, customQuestion) => {
    e?.preventDefault();

    const text = (customQuestion || question).trim();

    if (!text || loading) return;

    if (text.length > 1000) {
      setError("Question cannot exceed 1000 characters.");
      return;
    }

    setError("");
    setQuestion("");

    setMessages((prev) => [
      ...prev,
      { role: "user", text },
    ]);

    setLoading(true);

    try {
      const token = localStorage.getItem("spendwise_token");

      if (!token) {
        throw new Error("Session expired. Please login again.");
      }

      const response = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ question: text }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to get AI response.");
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.answer || "I could not generate an answer.",
        },
      ]);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    if (loading) return;
    setMessages([]);
    setError("");
    setQuestion("");
  };

  return (
    <div className="min-h-screen bg-[#F7FAFF] px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-5xl space-y-5">

        {/* BACK BUTTON */}

        <button
          onClick={() => navigate("/ai-assistant")}
          className="flex items-center gap-2 text-sm font-bold text-[#477EBB] transition hover:-translate-x-1"
        >
          <FaArrowLeft />
          Back to SpendWise AI
        </button>

        {/* CHAT HEADER */}

        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-[28px] bg-gradient-to-r from-[#E0FFFA] via-[#C6EBFD] to-[#7AACEB] p-5 shadow-md sm:p-7"
        >
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <motion.div
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 3, repeat: Infinity }}
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/50 text-3xl text-[#299C88] shadow-sm"
              >
                <FaRobot />
              </motion.div>

              <div>
                <h1 className="text-xl font-extrabold text-[#24476B] sm:text-2xl">
                  Ask SpendWise AI
                </h1>

                <div className="mt-1 flex items-center gap-2 text-xs font-semibold text-[#315D83]">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-[#299C88]" />
                  Your personal financial assistant
                </div>
              </div>
            </div>

            <button
              onClick={clearChat}
              disabled={messages.length === 0 || loading}
              title="Clear conversation"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/50 text-[#315D83] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FaTrash />
            </button>
          </div>

          <div className="absolute -bottom-16 -right-10 h-40 w-40 rounded-full bg-white/20 blur-2xl" />
        </motion.div>

        {/* CHAT WINDOW */}

        <div className="overflow-hidden rounded-[28px] border border-[#DCEBFA] bg-white shadow-md">

          {/* CHAT MESSAGES */}

          <div className="h-[calc(100dvh-310px)] min-h-[320px] max-h-[540px] space-y-5 overflow-y-auto bg-[#F8FBFF] p-3.5 sm:space-y-6 sm:p-7">

            {messages.length === 0 ? (
              <div className="flex min-h-full flex-col items-center justify-center px-2 py-6 text-center">

                <motion.div
                  animate={{ y: [0, -8, 0] }}
                  transition={{ duration: 3, repeat: Infinity }}
                  className="flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-[#E0FFFA] to-[#C6EBFD] text-4xl text-[#299C88] shadow-sm"
                >
                  <FaRobot />
                </motion.div>

                <h2 className="mt-6 text-xl font-extrabold text-[#24476B] sm:text-2xl">
                  Hello! How can I help you?
                </h2>

                <p className="mt-2 max-w-sm text-[15px] leading-7 text-gray-500">
                  I'm here to help you understand your expenses,
                  improve your savings and build smarter money habits.
                </p>

                <div className="mt-7 w-full max-w-xl">
                  <p className="mb-3 flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wide text-[#6B8EAD]">
                    <FaMagic className="text-[#299C88]" />
                    Try asking me
                  </p>

                  <div className="flex flex-wrap justify-center gap-2.5">
                    {suggestedQuestions.map((item) => (
                      <button
                        key={item}
                        onClick={() => sendMessage(null, item)}
                        disabled={loading}
                        className="rounded-full border border-[#DCEBFA] bg-white px-4 py-3 text-sm font-semibold text-[#477EBB] shadow-sm transition hover:-translate-y-0.5 hover:border-[#7AACEB] hover:bg-[#EAF4FF] disabled:opacity-50"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((message, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${
                    message.role === "user"
                      ? "justify-end"
                      : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[95%] rounded-2xl px-4 py-4 sm:max-w-[85%] sm:px-5 sm:py-5 ${
                      message.role === "user"
                        ? "rounded-br-sm bg-gradient-to-r from-[#7AACEB] to-[#8BC6ED] text-white shadow-sm"
                        : "rounded-bl-sm border border-[#DCEFEA] bg-white text-[#45566B] shadow-sm"
                    }`}
                  >
                    {message.role === "assistant" && (
                      <div className="mb-3 flex items-center gap-2 border-b border-[#E8F3F0] pb-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E0FFFA] text-lg text-[#299C88]">
                          <FaRobot />
                        </div>

                        <div>
                          <p className="text-sm font-extrabold text-[#24476B]">
                            SpendWise AI
                          </p>
                          <p className="text-xs text-gray-400">
                            Your money coach
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="whitespace-pre-line break-words text-[15px] leading-8 sm:text-base">
                      {message.text}
                    </div>
                  </div>
                </motion.div>
              ))
            )}

            {/* TYPING INDICATOR */}

            {loading && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex justify-start"
              >
                <div className="flex items-center gap-3 rounded-2xl rounded-bl-sm border border-[#DCEFEA] bg-white px-5 py-4 text-sm font-medium text-[#477EBB] shadow-sm">
                  <FaSpinner className="animate-spin text-[#299C88]" />
                  SpendWise AI is thinking...
                </div>
              </motion.div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* ERROR */}

          {error && (
            <div className="border-t border-red-100 bg-red-50 px-5 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {/* INPUT AREA */}

          <form
            onSubmit={(e) => sendMessage(e)}
            className="border-t border-[#DCEBFA] bg-white p-4 sm:p-5"
          >
            <div className="flex items-center gap-3 rounded-2xl border border-[#DCEBFA] bg-[#F7FAFF] p-2 transition focus-within:border-[#7AACEB] focus-within:ring-2 focus-within:ring-[#7AACEB]/20">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                maxLength={1000}
                disabled={loading}
                placeholder="Ask anything about your finances..."
                className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-[15px] text-gray-700 outline-none placeholder:text-gray-400 disabled:opacity-60"
              />

              <button
                type="submit"
                disabled={!question.trim() || loading}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-[#299C88] to-[#7AACEB] text-lg text-white shadow-md transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-50"
                title="Send message"
              >
                {loading ? (
                  <FaSpinner className="animate-spin" />
                ) : (
                  <FaPaperPlane />
                )}
              </button>
            </div>

            <p className="mt-2 text-center text-xs text-gray-400">
              Press send to start your financial conversation 💚
            </p>
          </form>
        </div>

        {/* FOOTER */}

        <div className="flex items-center justify-center gap-2 pb-3 text-center text-xs text-gray-400">
          <FaLeaf className="text-[#299C88]" />
          SpendWise AI can make mistakes. Review important financial decisions.
        </div>

      </div>
    </div>
  );
};

export default AIChat;
