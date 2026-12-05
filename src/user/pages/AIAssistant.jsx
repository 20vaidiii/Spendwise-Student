import React from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  FaRobot,
  FaChartLine,
  FaExclamationTriangle,
  FaLightbulb,
  FaComments,
  FaArrowRight,
  FaStar,
} from "react-icons/fa";

const features = [
  {
    title: "Spending Analysis",
    subtitle: "Understand your spending habits.",
    description: "See where your money goes.",
    icon: FaChartLine,
    path: "/ai-assistant/analysis",
    color: "#7AACEB",
    bg: "#EAF4FF",
    tag: "INSIGHTS",
  },
  {
    title: "Unusual Expenses",
    subtitle: "Spot unusual spending patterns.",
    description: "Keep an eye on your expenses.",
    icon: FaExclamationTriangle,
    path: "/ai-assistant/unusual-expenses",
    color: "#D77D9D",
    bg: "#FCE2DA",
    tag: "SMART DETECTION",
  },
  {
    title: "Smart Suggestions",
    subtitle: "Get tips made for your habits.",
    description: "Build better money habits.",
    icon: FaLightbulb,
    path: "/ai-assistant/suggestions",
    color: "#299C88",
    bg: "#E0FFFA",
    tag: "PERSONALIZED",
  },
  {
    title: "Ask SpendWise AI",
    subtitle: "Have a conversation with AI.",
    description: "Ask anything about your finances.",
    icon: FaComments,
    path: "/ai-assistant/chat",
    color: "#7AACEB",
    bg: "#C6EBFD",
    tag: "AI CHAT",
  },
];

const AIAssistant = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#F7FAFF] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-8">

        {/* HERO SECTION */}

        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-[30px] bg-gradient-to-br from-[#7AACEB] via-[#A9D6F5] to-[#C6EBFD] p-7 shadow-lg sm:p-10 lg:p-12"
        >
          <div className="absolute -right-16 -top-20 h-72 w-72 rounded-full bg-white/25 blur-3xl" />
          <div className="absolute -bottom-24 right-1/3 h-64 w-64 rounded-full bg-[#E0FFFA]/60 blur-3xl" />

          <div className="relative z-10 flex flex-col items-center justify-between gap-8 md:flex-row">
            <div className="max-w-2xl">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/50 bg-white/30 px-4 py-2 text-xs font-bold tracking-wide text-[#315B83]">
                <FaRobot />
                YOUR PERSONAL AI COMPANION
              </div>

              <h1 className="text-4xl font-extrabold leading-tight text-[#24476B] sm:text-5xl lg:text-6xl">
                Your Money,
                <br />
                <span className="text-white">Smarter.</span>
              </h1>

              <p className="mt-5 max-w-lg text-sm leading-7 text-[#315D83] sm:text-base">
                Meet your financial AI companion. Get insights,
                discover spending patterns and make smarter money decisions.
              </p>

              <button
                onClick={() => navigate("/ai-assistant/chat")}
                className="mt-7 inline-flex items-center gap-3 rounded-full bg-white px-6 py-3.5 text-sm font-bold text-[#477EBB] shadow-lg transition duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                Chat with AI
                <FaArrowRight />
              </button>
            </div>

            <motion.div
              animate={{ y: [0, -12, 0], rotate: [0, 3, 0] }}
              transition={{
                duration: 4,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="flex h-44 w-44 shrink-0 items-center justify-center rounded-[40px] border border-white/60 bg-white/30 shadow-2xl backdrop-blur-xl sm:h-56 sm:w-56"
            >
              <FaRobot className="text-8xl text-white drop-shadow-lg sm:text-9xl" />
            </motion.div>
          </div>

          <div className="absolute bottom-5 right-8 text-3xl text-white/50">
            ✦
          </div>
          <div className="absolute right-1/2 top-8 text-xl text-white/60">
            ✧
          </div>
        </motion.section>

        {/* FEATURE HEADING */}

        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[3px] text-[#7AACEB]">
              Explore your tools
            </p>
            <h2 className="mt-2 text-2xl font-extrabold text-[#24476B] sm:text-3xl">
              What can I help you with?
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Choose a feature to get started.
            </p>
          </div>

          <div className="hidden items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#477EBB] shadow-sm sm:flex">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#52B99D]" />
            AI Assistant Ready
          </div>
        </div>

        {/* FEATURE CARDS */}

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {features.map((feature, index) => {
            const Icon = feature.icon;

            return (
              <motion.button
                key={feature.title}
                type="button"
                onClick={() => navigate(feature.path)}
                initial={{ opacity: 0, y: 25 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -7 }}
                whileTap={{ scale: 0.98 }}
                className="group relative overflow-hidden rounded-[26px] border border-[#E5EFF9] bg-white p-6 text-left shadow-sm transition duration-300 hover:shadow-xl"
              >
                <div
                  className="absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-40 transition-transform duration-500 group-hover:scale-150"
                  style={{ backgroundColor: feature.bg }}
                />

                <div className="relative z-10">
                  <div className="mb-6 flex items-center justify-between">
                    <div
                      className="flex h-14 w-14 items-center justify-center rounded-2xl text-2xl shadow-sm transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110"
                      style={{
                        backgroundColor: feature.bg,
                        color: feature.color,
                      }}
                    >
                      <Icon />
                    </div>

                    <span className="text-[9px] font-extrabold tracking-wider text-gray-400">
                      {feature.tag}
                    </span>
                  </div>

                  <h3 className="text-lg font-extrabold text-[#24476B]">
                    {feature.title}
                  </h3>

                  <p className="mt-2 text-sm font-medium text-gray-600">
                    {feature.subtitle}
                  </p>

                  <p className="mt-1 text-xs text-gray-400">
                    {feature.description}
                  </p>

                  <div
                    className="mt-7 flex items-center justify-between border-t border-gray-100 pt-4 text-sm font-bold"
                    style={{ color: feature.color }}
                  >
                    Explore
                    <span className="flex h-9 w-9 items-center justify-center rounded-full transition-all duration-300 group-hover:translate-x-1"
                      style={{ backgroundColor: feature.bg }}
                    >
                      <FaArrowRight />
                    </span>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* BOTTOM STRIP */}

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-[#DCEBFA] bg-gradient-to-r from-[#EAF4FF] via-white to-[#E0FFFA] p-5 sm:flex-row"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-lg text-[#7AACEB] shadow-sm">
              <FaRobot />
            </div>
            <div>
              <p className="text-sm font-bold text-[#315B83]">
                Smarter choices start here.
              </p>
              <p className="text-xs text-gray-500">
                Your financial journey, made simpler.
              </p>
            </div>
          </div>

          <span className="text-xs font-semibold text-[#6C9ED7]">
            SpendWise AI ✨
          </span>
        </motion.div>

      </div>
    </div>
  );
};

export default AIAssistant;