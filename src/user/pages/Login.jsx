
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

import {
  FaWallet,
  FaEye,
  FaEyeSlash,
  FaEnvelope,
  FaLock,
  FaCheckCircle,
} from "react-icons/fa";

import { useAuth } from "../../context/AuthContext";
import { useAdminAuth } from "../../admin/context/AdminAuthContext";
import GoogleLoginButton from "../components/GoogleLoginButton";

const ADMIN_EMAIL = "admin@spendwise.com";

const Login = () => {
  const navigate = useNavigate();

  const { login } = useAuth();
  const { loginAdmin } = useAdminAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));

    if (error) setError("");
    if (success) setSuccess("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isLoading) return;

    setError("");
    setSuccess("");

    const email = formData.email.trim().toLowerCase();
    const password = formData.password;

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email) {
      setError("Please enter your email address.");
      return;
    }

    if (!emailPattern.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }

    try {
      setIsLoading(true);

      // ADMIN LOGIN
      if (email === ADMIN_EMAIL.toLowerCase()) {
        const result = await loginAdmin(email, password);

        if (!result.success) {
          setError(
            result.message || "Admin login failed. Please try again."
          );
          return;
        }

        setSuccess("Admin login successful!");

        navigate("/admin/dashboard", { replace: true });
        return;
      }

      // STUDENT LOGIN
      const result = await login(email, password);

      if (!result.success) {
        setError(result.message || "Login failed. Please try again.");
        return;
      }

      setSuccess("Login successful! Welcome back.");

      setFormData({
        email,
        password: "",
      });

      navigate("/dashboard", { replace: true });
    } catch (error) {
      console.error("Login error:", error);
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-dvh w-full bg-gradient-to-br from-[#FCE2DA] via-[#E0FFFA] to-[#C6EBFD] flex items-center justify-center px-4 py-6 sm:py-8 overflow-hidden">

      {/* BACKGROUND DECORATIONS */}

      <motion.div
        animate={{
          y: [0, -20, 0],
          x: [0, 10, 0],
          rotate: [0, 8, 0],
        }}
        transition={{
          duration: 6,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="absolute top-8 left-4 md:left-16 w-24 h-24 md:w-36 md:h-36 bg-[#EF99B4]/30 rounded-full blur-2xl"
      />

      <motion.div
        animate={{
          y: [0, 20, 0],
          x: [0, -10, 0],
          rotate: [0, -8, 0],
        }}
        transition={{
          duration: 7,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="absolute bottom-8 right-4 md:right-16 w-28 h-28 md:w-44 md:h-44 bg-[#7AACEB]/30 rounded-full blur-2xl"
      />

      <motion.div
        animate={{ scale: [1, 1.1, 1] }}
        transition={{
          duration: 5,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-[#E0FFFA]/60 rounded-full blur-3xl"
      />

      {/* MAIN CARD */}

      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className="relative z-10 w-full max-w-5xl md:min-h-[620px] bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl overflow-hidden border border-white/70"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 md:min-h-[620px]">

          {/* LEFT SIDE */}

          <div className="hidden md:flex relative bg-gradient-to-br from-[#7AACEB] via-[#C6EBFD] to-[#E0FFFA] p-10 lg:p-14 flex-col justify-center overflow-hidden">

            <motion.div
              animate={{ y: [0, -15, 0], x: [0, 10, 0] }}
              transition={{
                duration: 5,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute -top-16 -right-16 w-52 h-52 bg-white/30 rounded-full"
            />

            <motion.div
              animate={{ y: [0, 15, 0], x: [0, -10, 0] }}
              transition={{
                duration: 6,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute -bottom-20 -left-20 w-60 h-60 bg-[#EF99B4]/20 rounded-full"
            />

            <div className="relative z-10">

              <motion.div
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2, duration: 0.5 }}
                className="flex items-center gap-3 mb-9"
              >
                <div className="w-14 h-14 rounded-2xl bg-white shadow-lg flex items-center justify-center text-[#7AACEB]">
                  <FaWallet className="text-2xl" />
                </div>

                <div>
                  <h1 className="text-2xl font-bold text-[#374151]">
                    SpendWise
                  </h1>
                  <p className="text-sm text-[#6B7280]">
                    Student Finance
                  </p>
                </div>
              </motion.div>

              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.5 }}
                className="text-4xl lg:text-5xl font-bold text-[#374151] leading-tight mb-5"
              >
                Welcome
                <span className="block text-[#EF99B4]">
                  back!
                </span>
              </motion.h2>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.5 }}
                className="text-[#4B5563] text-base lg:text-lg leading-relaxed max-w-md"
              >
                Continue your journey towards smarter
                spending and stronger savings.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, duration: 0.5 }}
                className="mt-8 space-y-4"
              >
                {[
                  "Track your daily expenses",
                  "Manage your finances",
                  "Reach your savings goals",
                ].map((item) => (
                  <div key={item} className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-full bg-white/80 flex items-center justify-center text-[#6FCF97]">
                      <FaCheckCircle className="text-sm" />
                    </div>
                    <span className="text-[#374151] font-medium">
                      {item}
                    </span>
                  </div>
                ))}
              </motion.div>
            </div>
          </div>

          {/* RIGHT SIDE */}

          <div className="p-6 sm:p-8 md:p-10 lg:p-14 flex flex-col justify-center">

            {/* MOBILE LOGO */}

            <motion.div
              initial={{ opacity: 0, y: -15 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex md:hidden items-center justify-center gap-3 mb-7"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#E0FFFA] flex items-center justify-center text-[#7AACEB]">
                <FaWallet className="text-xl" />
              </div>

              <div>
                <h1 className="text-xl font-bold text-[#374151]">
                  SpendWise
                </h1>
                <p className="text-xs text-[#6B7280]">
                  Student Finance
                </p>
              </div>
            </motion.div>

            {/* HEADING */}

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mb-5 text-center"
            >
              <h2 className="text-3xl font-bold text-[#374151]">
                Login
              </h2>
              <p className="text-[#6B7280] mt-2">
                Welcome back! Please enter your details.
              </p>
            </motion.div>

            {/* GOOGLE LOGIN */}

            <GoogleLoginButton
              onError={(message) => {
                setError(message);
                setSuccess("");
              }}
              onSuccess={() => {
                setError("");
                setSuccess("Google login successful! Welcome back.");

                setTimeout(() => {
                  navigate("/dashboard", { replace: true });
                }, 500);
              }}
            />

            {/* OR DIVIDER */}

            <div className="flex items-center gap-3 mb-5">
              <div className="flex-1 h-px bg-[#D1D5DB]" />
              <span className="text-xs font-medium text-[#9CA3AF]">
                OR
              </span>
              <div className="flex-1 h-px bg-[#D1D5DB]" />
            </div>

            {/* ERROR */}

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm"
              >
                {error}
              </motion.div>
            )}

            {/* SUCCESS */}

            {success && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-5 p-3.5 rounded-xl bg-green-50 border border-green-200 text-green-600 text-sm"
              >
                {success}
              </motion.div>
            )}

            {/* LOGIN FORM */}

            <form
              onSubmit={handleSubmit}
              autoComplete="on"
              className="space-y-5"
            >
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-sm font-semibold text-[#374151] mb-2"
                >
                  Email Address
                </label>

                <div className="relative">
                  <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-[#7AACEB]" />

                  <input
                    id="login-email"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Enter your email"
                    autoComplete="username"
                    inputMode="email"
                    disabled={isLoading}
                    className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-[#C6EBFD] bg-white focus:outline-none focus:ring-2 focus:ring-[#7AACEB]/40 focus:border-[#7AACEB] text-[#374151] placeholder:text-[#9CA3AF] disabled:opacity-60"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-sm font-semibold text-[#374151] mb-2"
                >
                  Password
                </label>

                <div className="relative">
                  <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#7AACEB]" />

                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    disabled={isLoading}
                    className="w-full pl-11 pr-12 py-3.5 rounded-xl border border-[#C6EBFD] bg-white focus:outline-none focus:ring-2 focus:ring-[#7AACEB]/40 focus:border-[#7AACEB] text-[#374151] placeholder:text-[#9CA3AF] disabled:opacity-60"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword((previous) => !previous)
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#7AACEB]"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
              </div>

              {/* FORGOT PASSWORD */}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => navigate("/forgot-password")}
                  className="text-sm font-medium text-[#7AACEB] hover:text-[#EF99B4]"
                >
                  Forgot Password?
                </button>
              </div>

              {/* LOGIN BUTTON */}

              <motion.button
                type="submit"
                disabled={isLoading}
                whileHover={{ scale: isLoading ? 1 : 1.02 }}
                whileTap={{ scale: isLoading ? 1 : 0.98 }}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#7AACEB] to-[#EF99B4] text-white font-semibold shadow-lg shadow-[#7AACEB]/20 hover:shadow-xl disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isLoading ? "Logging in..." : "Login"}
              </motion.button>
            </form>

            {/* REGISTER LINK */}

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="text-center text-sm text-[#6B7280] mt-7"
            >
              Don't have an account?{" "}
              <Link
                to="/register"
                className="font-semibold text-[#7AACEB] hover:text-[#EF99B4]"
              >
                Create Account
              </Link>
            </motion.p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;
