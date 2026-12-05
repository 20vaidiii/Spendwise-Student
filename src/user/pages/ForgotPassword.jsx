
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaWallet,
  FaEnvelope,
  FaLock,
  FaShieldAlt,
  FaArrowLeft,
  FaCheckCircle,
  FaEye,
  FaEyeSlash,
  FaKey,
} from "react-icons/fa";

const API_URL = "http://localhost:5001/api";

const ForgotPassword = () => {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const clearMessages = () => {
    setError("");
    setSuccess("");
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    clearMessages();

    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to send OTP.");
      }

      setEmail(normalizedEmail);
      setSuccess(data.message || "If the account exists, an OTP has been sent.");
      setStep(2);
    } catch (err) {
      setError(err.message || "Unable to send OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    clearMessages();

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "OTP verification failed.");
      }

      if (!data.resetToken) {
        throw new Error("Reset token was not received. Please try again.");
      }

      setResetToken(data.resetToken);
      setSuccess("OTP verified successfully!");
      setStep(3);
    } catch (err) {
      setError(err.message || "OTP verification failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    clearMessages();

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          resetToken,
          newPassword: password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Password reset failed.");
      }

      setSuccess("Password reset successfully! Redirecting to login...");

      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 1800);
    } catch (err) {
      setError(err.message || "Password reset failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const stepTitles = {
    1: "Forgot Password?",
    2: "Verify OTP",
    3: "Create New Password",
  };

  const stepDescriptions = {
    1: "Enter your registered email address. We'll send you a verification code.",
    2: "Enter the 6-digit verification code sent to your email address.",
    3: "Your identity is verified. Create a strong new password.",
  };

  return (
    <div className="relative min-h-screen w-full bg-gradient-to-br from-[#FCE2DA] via-[#E0FFFA] to-[#C6EBFD] flex items-center justify-center px-4 py-10 overflow-hidden">

      {/* BACKGROUND DECORATIONS */}

      <motion.div
        animate={{ y: [0, -20, 0], x: [0, 10, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-10 left-5 md:left-20 w-32 h-32 bg-[#EF99B4]/30 rounded-full blur-2xl"
      />

      <motion.div
        animate={{ y: [0, 20, 0], x: [0, -10, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-10 right-5 md:right-20 w-40 h-40 bg-[#7AACEB]/30 rounded-full blur-2xl"
      />

      {/* MAIN CARD */}

      <motion.div
        initial={{ opacity: 0, y: 35, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6 }}
        className="relative z-10 w-full max-w-xl bg-white/85 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/70 p-7 sm:p-10"
      >

        {/* LOGO */}

        <div className="flex justify-center mb-7">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#7AACEB] to-[#C6EBFD] flex items-center justify-center text-white shadow-lg">
            <FaWallet className="text-3xl" />
          </div>
        </div>

        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-[#374151]">
            SpendWise Student
          </h1>

          <h2 className="text-3xl font-bold text-[#374151] mt-5">
            {stepTitles[step]}
          </h2>

          <p className="text-[#6B7280] mt-3 leading-relaxed">
            {stepDescriptions[step]}
          </p>
        </div>

        {/* STEP INDICATOR */}

        <div className="flex items-center justify-center gap-3 mb-8">
          {[1, 2, 3].map((item) => (
            <div key={item} className="flex items-center gap-3">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center font-semibold text-sm transition-all ${
                  step >= item
                    ? "bg-[#7AACEB] text-white shadow-md"
                    : "bg-[#E5E7EB] text-[#9CA3AF]"
                }`}
              >
                {step > item ? <FaCheckCircle /> : item}
              </div>

              {item !== 3 && (
                <div
                  className={`w-10 sm:w-16 h-1 rounded-full ${
                    step > item ? "bg-[#7AACEB]" : "bg-[#E5E7EB]"
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        {/* ERROR */}

        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* SUCCESS */}

        <AnimatePresence>
          {success && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mb-5 p-3.5 rounded-xl bg-green-50 border border-green-200 text-green-700 text-sm"
            >
              {success}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">

          {/* STEP 1: EMAIL */}

          {step === 1 && (
            <motion.form
              key="email"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              onSubmit={handleSendOtp}
              className="space-y-5"
            >
              <div>
                <label className="block text-sm font-semibold text-[#374151] mb-2">
                  Registered Email Address
                </label>

                <div className="relative">
                  <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-[#7AACEB]" />

                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearMessages();
                    }}
                    placeholder="Enter your registered email"
                    autoComplete="email"
                    required
                    disabled={loading}
                    className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-[#C6EBFD] bg-white focus:outline-none focus:ring-2 focus:ring-[#7AACEB]/40 focus:border-[#7AACEB] text-[#374151]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#7AACEB] to-[#EF99B4] text-white font-semibold shadow-lg hover:shadow-xl transition disabled:opacity-60"
              >
                {loading ? "Sending OTP..." : "Send Verification OTP"}
              </button>
            </motion.form>
          )}

          {/* STEP 2: OTP */}

          {step === 2 && (
            <motion.form
              key="otp"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              onSubmit={handleVerifyOtp}
              className="space-y-5"
            >
              <div className="text-center">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-[#E0FFFA] flex items-center justify-center text-[#7AACEB] mb-3">
                  <FaShieldAlt className="text-2xl" />
                </div>

                <p className="text-sm text-[#6B7280]">
                  Verification code sent to
                </p>

                <p className="font-semibold text-[#374151] break-all">
                  {email}
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#374151] mb-2">
                  6-Digit OTP
                </label>

                <input
                  type="text"
                  value={otp}
                  onChange={(e) => {
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
                    clearMessages();
                  }}
                  placeholder="Enter 6-digit OTP"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  disabled={loading}
                  className="w-full py-4 px-4 text-center text-2xl tracking-[0.5em] font-bold rounded-xl border border-[#C6EBFD] focus:outline-none focus:ring-2 focus:ring-[#7AACEB]/40 text-[#374151]"
                />
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#7AACEB] to-[#EF99B4] text-white font-semibold shadow-lg disabled:opacity-60"
              >
                {loading ? "Verifying..." : "Verify OTP"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setOtp("");
                  clearMessages();
                }}
                disabled={loading}
                className="w-full text-sm font-medium text-[#7AACEB] hover:text-[#EF99B4]"
              >
                Change Email Address
              </button>
            </motion.form>
          )}

          {/* STEP 3: NEW PASSWORD */}

          {step === 3 && (
            <motion.form
              key="password"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              onSubmit={handleResetPassword}
              className="space-y-5"
            >
              <div>
                <label className="block text-sm font-semibold text-[#374151] mb-2">
                  New Password
                </label>

                <div className="relative">
                  <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#7AACEB]" />

                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearMessages();
                    }}
                    placeholder="Enter new password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    disabled={loading}
                    className="w-full pl-11 pr-12 py-3.5 rounded-xl border border-[#C6EBFD] focus:outline-none focus:ring-2 focus:ring-[#7AACEB]/40 text-[#374151]"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((previous) => !previous)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#6B7280]"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>

                <p className="text-xs text-[#9CA3AF] mt-2">
                  Minimum 8 characters.
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#374151] mb-2">
                  Confirm New Password
                </label>

                <div className="relative">
                  <FaKey className="absolute left-4 top-1/2 -translate-y-1/2 text-[#7AACEB]" />

                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      clearMessages();
                    }}
                    placeholder="Confirm new password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    disabled={loading}
                    className="w-full pl-11 pr-12 py-3.5 rounded-xl border border-[#C6EBFD] focus:outline-none focus:ring-2 focus:ring-[#7AACEB]/40 text-[#374151]"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword((previous) => !previous)
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#6B7280]"
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#7AACEB] to-[#EF99B4] text-white font-semibold shadow-lg hover:shadow-xl transition disabled:opacity-60"
              >
                {loading ? "Resetting Password..." : "Reset Password"}
              </button>
            </motion.form>
          )}

        </AnimatePresence>

        {/* BACK TO LOGIN */}

        <div className="mt-8 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#7AACEB] hover:text-[#EF99B4] transition"
          >
            <FaArrowLeft />
            Back to Login
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

export default ForgotPassword;
