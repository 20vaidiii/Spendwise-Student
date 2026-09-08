import { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

import {
  FaLock,
  FaEnvelope,
  FaArrowRight,
  FaShieldAlt,
  FaChartLine,
  FaUsers,
  FaWallet,
  FaEye,
  FaEyeSlash,
} from "react-icons/fa";

import { useAdminAuth } from "../context/AdminAuthContext";

const AdminLogin = () => {
  const navigate = useNavigate();

  const { loginAdmin } = useAdminAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // =====================================
  // Handle Admin Login
  // =====================================
  const handleSubmit = (event) => {
    event.preventDefault();

    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);

    setTimeout(() => {
      const result = loginAdmin(email, password);

      if (result.success) {
        navigate("/admin/dashboard", {
          replace: true,
        });
      } else {
        setError(result.message);
        setLoading(false);
      }
    }, 500);
  };

  // =====================================
  // Main UI
  // =====================================
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#FCE2DA] via-[#E0FFFA] to-[#C6EBFD] px-4 py-8">

      {/* =====================================
          Decorative Background
      ===================================== */}

      <motion.div
        animate={{
          x: [0, 30, 0],
          y: [0, -20, 0],
        }}
        transition={{
          duration: 7,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#EF99B4]/25 blur-3xl"
      />

      <motion.div
        animate={{
          x: [0, -30, 0],
          y: [0, 25, 0],
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#7AACEB]/25 blur-3xl"
      />

      {/* =====================================
          Floating Shapes
      ===================================== */}

      <motion.div
        animate={{
          rotate: 360,
          y: [0, -15, 0],
        }}
        transition={{
          rotate: {
            duration: 20,
            repeat: Infinity,
            ease: "linear",
          },
          y: {
            duration: 4,
            repeat: Infinity,
            ease: "easeInOut",
          },
        }}
        className="absolute left-[8%] top-[18%] hidden h-14 w-14 rounded-2xl border border-white/60 bg-white/30 backdrop-blur-md sm:block"
      />

      <motion.div
        animate={{
          rotate: -360,
          y: [0, 15, 0],
        }}
        transition={{
          rotate: {
            duration: 18,
            repeat: Infinity,
            ease: "linear",
          },
          y: {
            duration: 5,
            repeat: Infinity,
            ease: "easeInOut",
          },
        }}
        className="absolute bottom-[15%] right-[10%] hidden h-10 w-10 rounded-full border border-white/60 bg-white/30 backdrop-blur-md sm:block"
      />

      {/* =====================================
          Main Card
      ===================================== */}

      <motion.div
        initial={{
          opacity: 0,
          y: 30,
          scale: 0.97,
        }}
        animate={{
          opacity: 1,
          y: 0,
          scale: 1,
        }}
        transition={{
          duration: 0.6,
        }}
        className="relative z-10 w-full max-w-5xl overflow-hidden rounded-[2rem] border border-white/70 bg-white/70 shadow-2xl backdrop-blur-2xl"
      >
        <div className="grid lg:grid-cols-2">

          {/* =====================================
              LEFT SIDE
          ===================================== */}

          <div className="relative hidden overflow-hidden bg-gradient-to-br from-[#7AACEB] via-[#8EBCEF] to-[#EF99B4] p-10 text-white lg:flex lg:flex-col lg:justify-between">

            <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl" />

            <div className="absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-white/10 blur-3xl" />

            <div className="relative">

              {/* Logo */}

              <div className="flex items-center gap-3">

                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 shadow-lg backdrop-blur-md">
                  <FaShieldAlt className="text-xl" />
                </div>

                <div>
                  <h1 className="text-xl font-black">
                    SpendWise
                    <span className="text-[#FCE2DA]">.</span>
                  </h1>

                  <p className="text-xs font-medium text-white/70">
                    Administration Panel
                  </p>
                </div>

              </div>

              {/* Heading */}

              <div className="mt-20">

                <p className="text-sm font-semibold text-white/70">
                  Welcome, Administrator 👋
                </p>

                <h2 className="mt-3 text-4xl font-black leading-tight">
                  Manage your
                  <br />
                  SpendWise platform.
                </h2>

                <p className="mt-5 max-w-md text-sm leading-7 text-white/75">
                  Monitor users, analyze financial activity,
                  and keep the SpendWise experience running
                  smoothly from one powerful dashboard.
                </p>

              </div>

              {/* Features */}

              <div className="mt-10 space-y-4">

                {/* User Management */}

                <div className="flex items-center gap-4">

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
                    <FaUsers />
                  </div>

                  <div>
                    <p className="font-bold">
                      User Management
                    </p>

                    <p className="text-xs text-white/60">
                      Monitor registered users
                    </p>
                  </div>

                </div>

                {/* Financial Analytics */}

                <div className="flex items-center gap-4">

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
                    <FaChartLine />
                  </div>

                  <div>
                    <p className="font-bold">
                      Financial Analytics
                    </p>

                    <p className="text-xs text-white/60">
                      Understand platform activity
                    </p>
                  </div>

                </div>

                {/* Smart Reports */}

                <div className="flex items-center gap-4">

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
                    <FaWallet />
                  </div>

                  <div>
                    <p className="font-bold">
                      Smart Reports
                    </p>

                    <p className="text-xs text-white/60">
                      View financial insights
                    </p>
                  </div>

                </div>

              </div>

            </div>

            <p className="relative text-xs text-white/50">
              SpendWise Admin • Secure Management
            </p>

          </div>

          {/* =====================================
              RIGHT SIDE - LOGIN FORM
          ===================================== */}

          <div className="p-6 sm:p-10 lg:p-12">

            {/* Mobile Logo */}

            <div className="mb-8 flex items-center gap-3 lg:hidden">

              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7AACEB] to-[#EF99B4] text-white shadow-lg">
                <FaShieldAlt />
              </div>

              <div>

                <h1 className="text-xl font-black text-[#374151]">
                  SpendWise
                  <span className="text-[#EF99B4]">.</span>
                </h1>

                <p className="text-xs text-[#9CA3AF]">
                  Admin Panel
                </p>

              </div>

            </div>

            {/* Heading */}

            <div className="mb-8">

              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E0FFFA] text-xl text-[#7AACEB] shadow-sm">
                <FaShieldAlt />
              </div>

              <p className="text-sm font-semibold text-[#7AACEB]">
                Administrator Access
              </p>

              <h2 className="mt-2 text-3xl font-black text-[#374151]">
                Welcome back
                <span className="text-[#EF99B4]">!</span>
              </h2>

              <p className="mt-2 text-sm leading-6 text-[#6B7280]">
                Sign in to access the SpendWise administration
                dashboard.
              </p>

            </div>

            {/* =====================================
                Error Message
            ===================================== */}

            {error && (
              <motion.div
                initial={{
                  opacity: 0,
                  y: -10,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                className="mb-5 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-500"
              >
                {error}
              </motion.div>
            )}

            {/* =====================================
                Login Form
            ===================================== */}

            <form
              onSubmit={handleSubmit}
              className="space-y-5"
            >

              {/* Email */}

              <div>

                <label
                  htmlFor="admin-email"
                  className="mb-2 block text-sm font-bold text-[#374151]"
                >
                  Admin Email
                </label>

                <div className="relative">

                  <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />

                  <input
                    id="admin-email"
                    type="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setError("");
                    }}
                    placeholder="admin@spendwise.com"
                    autoComplete="email"
                    disabled={loading}
                    className="w-full rounded-2xl border border-[#E5E7EB] bg-white/80 py-3.5 pl-11 pr-4 text-sm font-medium text-[#374151] outline-none placeholder:text-[#B0B7C3] focus:border-[#7AACEB] focus:ring-4 focus:ring-[#C6EBFD]/50 disabled:cursor-not-allowed disabled:opacity-70"
                  />

                </div>

              </div>

              {/* Password */}

              <div>

                <label
                  htmlFor="admin-password"
                  className="mb-2 block text-sm font-bold text-[#374151]"
                >
                  Password
                </label>

                <div className="relative">

                  <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />

                  <input
                    id="admin-password"
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setError("");
                    }}
                    placeholder="Enter admin password"
                    autoComplete="current-password"
                    disabled={loading}
                    className="w-full rounded-2xl border border-[#E5E7EB] bg-white/80 py-3.5 pl-11 pr-12 text-sm font-medium text-[#374151] outline-none placeholder:text-[#B0B7C3] focus:border-[#7AACEB] focus:ring-4 focus:ring-[#C6EBFD]/50 disabled:cursor-not-allowed disabled:opacity-70"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword(
                        (value) => !value
                      )
                    }
                    disabled={loading}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#9CA3AF] transition hover:text-[#7AACEB] disabled:cursor-not-allowed"
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >
                    {showPassword ? (
                      <FaEyeSlash />
                    ) : (
                      <FaEye />
                    )}
                  </button>

                </div>

              </div>

              {/* Login Button */}

              <motion.button
                type="submit"
                disabled={loading}
                whileHover={{
                  scale: loading ? 1 : 1.02,
                }}
                whileTap={{
                  scale: loading ? 1 : 0.98,
                }}
                className="flex w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-[#7AACEB] to-[#EF99B4] px-5 py-4 text-sm font-black text-white shadow-lg shadow-[#7AACEB]/20 transition disabled:cursor-not-allowed disabled:opacity-70"
              >

                {loading ? (
                  <>
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />

                    Signing in...
                  </>
                ) : (
                  <>
                    Sign in to Admin

                    <FaArrowRight />
                  </>
                )}

              </motion.button>

            </form>

            {/* =====================================
                Demo Credentials
            ===================================== */}

            <div className="mt-7 rounded-2xl border border-[#C6EBFD] bg-[#E0FFFA]/70 p-4">

              <div className="flex items-start gap-3">

                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#7AACEB] shadow-sm">
                  <FaLock className="text-sm" />
                </div>

                <div>

                  <p className="text-xs font-black text-[#374151]">
                    Demo Admin Credentials
                  </p>

                  <p className="mt-1 text-xs text-[#6B7280]">
                    Email:{" "}
                    <span className="font-bold text-[#374151]">
                      admin@spendwise.com
                    </span>
                  </p>

                  <p className="mt-1 text-xs text-[#6B7280]">
                    Password:{" "}
                    <span className="font-bold text-[#374151]">
                      admin123
                    </span>
                  </p>

                </div>

              </div>

            </div>

            {/* =====================================
                Security Note
            ===================================== */}

            <div className="mt-6 flex items-center justify-center gap-2 text-center text-[11px] text-[#9CA3AF]">

              <FaShieldAlt />

              <span>
                Authorized administrators only
              </span>

            </div>

          </div>

        </div>
      </motion.div>

    </div>
  );
};

export default AdminLogin;