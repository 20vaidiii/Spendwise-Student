import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

import {
  FaWallet,
  FaEye,
  FaEyeSlash,
  FaUser,
  FaEnvelope,
  FaLock,
  FaCheckCircle,
} from "react-icons/fa";

import { useAuth } from "../../context/AuthContext";

const Register = () => {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // =================================
  // HANDLE INPUT CHANGES
  // =================================
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));

    if (error) {
      setError("");
    }

    if (success) {
      setSuccess("");
    }
  };

  // =================================
  // HANDLE REGISTRATION
  // =================================
  const handleSubmit = (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    // IMPORTANT:
    // Read actual values directly from the form.
    // This helps with mobile browser autofill.
    const submittedData = new FormData(e.currentTarget);

    const name = String(
      submittedData.get("name") || ""
    ).trim();

    const email = String(
      submittedData.get("email") || ""
    )
      .trim()
      .toLowerCase();

    const password = String(
      submittedData.get("password") || ""
    );

    const confirmPassword = String(
      submittedData.get("confirmPassword") || ""
    );

    // =================================
    // EMPTY FIELD VALIDATION
    // =================================
    if (
      !name ||
      !email ||
      !password ||
      !confirmPassword
    ) {
      setError("Please fill in all fields.");
      return;
    }

    // =================================
    // NAME VALIDATION
    // =================================
    if (name.length < 2) {
      setError(
        "Name must contain at least 2 characters."
      );
      return;
    }

    // =================================
    // EMAIL VALIDATION
    // =================================
    const emailPattern =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    // =================================
    // PASSWORD VALIDATION
    // =================================
    if (password.length < 6) {
      setError(
        "Password must contain at least 6 characters."
      );
      return;
    }

    // =================================
    // CONFIRM PASSWORD
    // =================================
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    // =================================
    // REGISTER USING AUTH CONTEXT
    // IMPORTANT:
    // AuthContext expects an OBJECT.
    // =================================
    const result = register({
      name,
      email,
      password,
    });

    if (!result.success) {
      setError(result.message);
      return;
    }

    // =================================
    // REGISTRATION SUCCESS
    // =================================
    setSuccess(
      "Account created successfully! Redirecting to login..."
    );

    // Clear form
    setFormData({
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    });

    // Redirect to login
    setTimeout(() => {
      navigate("/login");
    }, 1200);
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-[#FCE2DA] via-[#E0FFFA] to-[#C6EBFD] flex items-center justify-center px-4 py-8 overflow-hidden">

      {/* =================================
          BACKGROUND DECORATIONS
      ================================= */}

      <motion.div
        animate={{
          y: [0, -20, 0],
          rotate: [0, 8, 0],
        }}
        transition={{
          duration: 5,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="absolute top-10 left-5 md:left-16 w-24 h-24 md:w-32 md:h-32 bg-[#EF99B4]/30 rounded-full blur-2xl"
      />

      <motion.div
        animate={{
          y: [0, 25, 0],
          rotate: [0, -8, 0],
        }}
        transition={{
          duration: 6,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="absolute bottom-10 right-5 md:right-16 w-28 h-28 md:w-40 md:h-40 bg-[#7AACEB]/30 rounded-full blur-2xl"
      />

      {/* =================================
          MAIN CARD
      ================================= */}

      <motion.div
        initial={{
          opacity: 0,
          y: 40,
          scale: 0.96,
        }}
        animate={{
          opacity: 1,
          y: 0,
          scale: 1,
        }}
        transition={{
          duration: 0.6,
        }}
        className="relative z-10 w-full max-w-5xl bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl overflow-hidden border border-white/60"
      >
        <div className="grid grid-cols-1 md:grid-cols-2">

          {/* =================================
              LEFT SIDE
          ================================= */}

          <div className="hidden md:flex relative bg-gradient-to-br from-[#7AACEB] via-[#C6EBFD] to-[#E0FFFA] p-10 lg:p-14 flex-col justify-center overflow-hidden">

            <motion.div
              animate={{
                y: [0, -15, 0],
                x: [0, 10, 0],
              }}
              transition={{
                duration: 5,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute -top-16 -right-16 w-48 h-48 bg-white/30 rounded-full"
            />

            <motion.div
              animate={{
                y: [0, 15, 0],
                x: [0, -10, 0],
              }}
              transition={{
                duration: 6,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute -bottom-20 -left-16 w-56 h-56 bg-[#EF99B4]/20 rounded-full"
            />

            <div className="relative z-10">

              {/* Logo */}
              <motion.div
                initial={{
                  opacity: 0,
                  x: -30,
                }}
                animate={{
                  opacity: 1,
                  x: 0,
                }}
                transition={{
                  delay: 0.2,
                }}
                className="flex items-center gap-3 mb-8"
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

              {/* Heading */}
              <motion.h2
                initial={{
                  opacity: 0,
                  y: 20,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                transition={{
                  delay: 0.3,
                }}
                className="text-4xl lg:text-5xl font-bold text-[#374151] leading-tight mb-5"
              >
                Start your
                <span className="block text-[#EF99B4]">
                  smart money
                </span>
                journey.
              </motion.h2>

              <motion.p
                initial={{
                  opacity: 0,
                  y: 20,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                transition={{
                  delay: 0.4,
                }}
                className="text-[#4B5563] text-base lg:text-lg leading-relaxed max-w-md"
              >
                Create your SpendWise account and take
                control of your student finances with simple
                and smart money management.
              </motion.p>

              {/* Features */}
              <motion.div
                initial={{
                  opacity: 0,
                  y: 20,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                transition={{
                  delay: 0.5,
                }}
                className="mt-8 space-y-4"
              >
                {[
                  "Track your daily expenses",
                  "Set smart budgets",
                  "Build your savings",
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-3"
                  >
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

          {/* =================================
              RIGHT SIDE
          ================================= */}

          <div className="p-6 sm:p-8 md:p-10 lg:p-14">

            {/* Mobile Logo */}
            <div className="flex md:hidden items-center justify-center gap-3 mb-7">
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
            </div>

            {/* Heading */}
            <div className="mb-7">
              <h2 className="text-3xl font-bold text-[#374151]">
                Create Account
              </h2>

              <p className="text-[#6B7280] mt-2">
                Join SpendWise and start managing your money.
              </p>
            </div>

            {/* Error */}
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
                className="mb-5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm"
              >
                {error}
              </motion.div>
            )}

            {/* Success */}
            {success && (
              <motion.div
                initial={{
                  opacity: 0,
                  y: -10,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                className="mb-5 p-3 rounded-xl bg-green-50 border border-green-200 text-green-600 text-sm"
              >
                {success}
              </motion.div>
            )}

            {/* =================================
                FORM
            ================================= */}

            <form
              onSubmit={handleSubmit}
              autoComplete="on"
              className="space-y-5"
            >

              {/* Name */}
              <div>
                <label
                  htmlFor="register-name"
                  className="block text-sm font-semibold text-[#374151] mb-2"
                >
                  Full Name
                </label>

                <div className="relative">
                  <FaUser className="absolute left-4 top-1/2 -translate-y-1/2 text-[#7AACEB]" />

                  <input
                    id="register-name"
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    autoComplete="name"
                    className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-[#C6EBFD] bg-white focus:outline-none focus:ring-2 focus:ring-[#7AACEB]/40 focus:border-[#7AACEB] text-[#374151] placeholder:text-[#9CA3AF]"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="register-email"
                  className="block text-sm font-semibold text-[#374151] mb-2"
                >
                  Email Address
                </label>

                <div className="relative">
                  <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-[#7AACEB]" />

                  <input
                    id="register-email"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Enter your email"
                    autoComplete="email"
                    inputMode="email"
                    className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-[#C6EBFD] bg-white focus:outline-none focus:ring-2 focus:ring-[#7AACEB]/40 focus:border-[#7AACEB] text-[#374151] placeholder:text-[#9CA3AF]"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="register-password"
                  className="block text-sm font-semibold text-[#374151] mb-2"
                >
                  Password
                </label>

                <div className="relative">
                  <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#7AACEB]" />

                  <input
                    id="register-password"
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Create a password"
                    autoComplete="new-password"
                    className="w-full pl-11 pr-12 py-3.5 rounded-xl border border-[#C6EBFD] bg-white focus:outline-none focus:ring-2 focus:ring-[#7AACEB]/40 focus:border-[#7AACEB] text-[#374151] placeholder:text-[#9CA3AF]"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword(
                        (previous) => !previous
                      )
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#7AACEB]"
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

                <p className="text-xs text-[#6B7280] mt-2">
                  Password must contain at least 6 characters.
                </p>
              </div>

              {/* Confirm Password */}
              <div>
                <label
                  htmlFor="register-confirmPassword"
                  className="block text-sm font-semibold text-[#374151] mb-2"
                >
                  Confirm Password
                </label>

                <div className="relative">
                  <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#7AACEB]" />

                  <input
                    id="register-confirmPassword"
                    type={
                      showConfirmPassword
                        ? "text"
                        : "password"
                    }
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Confirm your password"
                    autoComplete="new-password"
                    className="w-full pl-11 pr-12 py-3.5 rounded-xl border border-[#C6EBFD] bg-white focus:outline-none focus:ring-2 focus:ring-[#7AACEB]/40 focus:border-[#7AACEB] text-[#374151] placeholder:text-[#9CA3AF]"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(
                        (previous) => !previous
                      )
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#7AACEB]"
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirm password"
                        : "Show confirm password"
                    }
                  >
                    {showConfirmPassword ? (
                      <FaEyeSlash />
                    ) : (
                      <FaEye />
                    )}
                  </button>
                </div>
              </div>

              {/* Create Account */}
              <motion.button
                type="submit"
                whileHover={{
                  scale: 1.02,
                }}
                whileTap={{
                  scale: 0.98,
                }}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#7AACEB] to-[#EF99B4] text-white font-semibold shadow-lg shadow-[#7AACEB]/20 hover:shadow-xl"
              >
                Create Account
              </motion.button>
            </form>

            {/* Login Link */}
            <p className="text-center text-sm text-[#6B7280] mt-7">
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-semibold text-[#7AACEB] hover:text-[#EF99B4]"
              >
                Login
              </Link>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Register;