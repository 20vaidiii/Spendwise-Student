import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

import {
  FaMoneyBillWave,
  FaWallet,
  FaArrowRight,
  FaTimes,
} from "react-icons/fa";

import { useAuth } from "../../context/AuthContext";
import { useExpenses } from "../../context/ExpenseContext";

const IncomeSetupModal = () => {
  const { user } = useAuth();

  const {
    monthlyIncome,
    updateMonthlyIncome,
    loadingData,
  } = useExpenses();

  const [isOpen, setIsOpen] = useState(false);

  const [income, setIncome] = useState("");

  const [error, setError] = useState("");

  const [isSaving, setIsSaving] = useState(false);

  /*
  ============================================================
  USER-SPECIFIC STORAGE KEY
  ============================================================

  Every user gets a different key.

  Example:

  User A:
  spendwise_income_setup_abc123

  User B:
  spendwise_income_setup_xyz456

  Therefore, users cannot share their income setup status.
  */

  const storageKey = user
    ? `spendwise_income_setup_${user.id}`
    : null;

  /*
  ============================================================
  CURRENT MONTH
  ============================================================
  */

  const getCurrentMonthKey = () => {
    const now = new Date();

    const year = now.getFullYear();

    const month = String(
      now.getMonth() + 1
    ).padStart(2, "0");

    return `${year}-${month}`;
  };

  /*
  ============================================================
  CHECK WHETHER MODAL SHOULD OPEN
  ============================================================
  */

  useEffect(() => {
    if (
      loadingData ||
      !user?.id ||
      !storageKey
    ) {
      setIsOpen(false);
      return;
    }

    const currentMonth =
      getCurrentMonthKey();

    try {
      const savedSetup =
        localStorage.getItem(storageKey);

      /*
      ----------------------------------------------------------
      FIRST TIME USER
      ----------------------------------------------------------
      */

      if (!savedSetup) {
        setIncome(
          monthlyIncome > 0
            ? String(monthlyIncome)
            : ""
        );

        setError("");

        setIsOpen(true);

        return;
      }

      const setupData =
        JSON.parse(savedSetup);

      /*
      ----------------------------------------------------------
      NEW MONTH
      ----------------------------------------------------------

      Example:

      Saved:
      2026-09

      Current:
      2026-10

      Modal opens again.
      */

      if (
        !setupData?.monthKey ||
        setupData.monthKey !== currentMonth
      ) {
        setIncome("");

        setError("");

        setIsOpen(true);

        return;
      }

      /*
      ----------------------------------------------------------
      SAME MONTH
      ----------------------------------------------------------

      Don't show the modal again.
      */

      setIsOpen(false);
    } catch (error) {
      console.error(
        "Failed to read income setup:",
        error
      );

      /*
      If storage data is corrupted,
      ask the user to set income again.
      */

      setIncome("");

      setError("");

      setIsOpen(true);
    }
  }, [
    user?.id,
    storageKey,
    loadingData,
  ]);

  /*
  ============================================================
  HANDLE INCOME INPUT
  ============================================================
  */

  const handleIncomeChange = (event) => {
    const value = event.target.value;

    setIncome(value);

    if (error) {
      setError("");
    }
  };

  /*
  ============================================================
  SAVE INCOME
  ============================================================
  */

  const handleSubmit = (event) => {
    event.preventDefault();

    const numericIncome =
      Number(income);

    /*
    ----------------------------------------------------------
    VALIDATION
    ----------------------------------------------------------
    */

    if (
      !income ||
      !Number.isFinite(numericIncome) ||
      numericIncome <= 0
    ) {
      setError(
        "Please enter a valid monthly income."
      );

      return;
    }

    if (numericIncome > 100000000) {
      setError(
        "Please enter a reasonable income amount."
      );

      return;
    }

    if (!storageKey) {
      setError(
        "Unable to identify your account. Please login again."
      );

      return;
    }

    setIsSaving(true);

    setError("");

    /*
    ----------------------------------------------------------
    UPDATE GLOBAL INCOME
    ----------------------------------------------------------

    This updates the ExpenseContext.

    Therefore:

    Income
       ↓
    Dashboard
       ↓
    Spending Overview
       ↓
    Expenses
       ↓
    Savings
       ↓
    Budget
    */

    const updated =
      updateMonthlyIncome(
        numericIncome
      );

    if (updated === false) {
      setError(
        "Unable to save your income. Please try again."
      );

      setIsSaving(false);

      return;
    }

    /*
    ----------------------------------------------------------
    SAVE THIS MONTH'S SETUP
    ----------------------------------------------------------
    */

    const currentMonth =
      getCurrentMonthKey();

    const setupData = {
      monthKey: currentMonth,

      income: numericIncome,

      updatedAt:
        new Date().toISOString(),
    };

    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify(setupData)
      );

      /*
      Close only after everything
      has been successfully saved.
      */

      setIsOpen(false);

      setIncome(
        String(numericIncome)
      );

      setIsSaving(false);
    } catch (storageError) {
      console.error(
        "Failed to save income setup:",
        storageError
      );

      setError(
        "Income was updated, but we couldn't save the monthly reminder. Please try again."
      );

      setIsSaving(false);
    }
  };

  /*
  ============================================================
  CLOSE MODAL
  ============================================================
  */

  const handleClose = () => {
    /*
    We do NOT save anything here.

    Therefore, if the user has not entered income,
    the modal can appear again later.
    */

    setIsOpen(false);

    setError("");
  };

  /*
  ============================================================
  UI
  ============================================================
  */

  return (
    <AnimatePresence>
      {isOpen && user && (
        <>
          {/* ==================================================
              OVERLAY
          ================================================== */}

          <motion.div
            initial={{
              opacity: 0,
            }}
            animate={{
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            className="fixed inset-0 z-[100] bg-[#374151]/40 backdrop-blur-md"
          />

          {/* ==================================================
              MODAL WRAPPER
          ================================================== */}

          <motion.div
            initial={{
              opacity: 0,
              scale: 0.9,
              y: 30,
            }}
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
            }}
            exit={{
              opacity: 0,
              scale: 0.9,
              y: 30,
            }}
            transition={{
              type: "spring",
              stiffness: 260,
              damping: 22,
            }}
            className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto px-4 py-6"
          >
            {/* ==================================================
                MODAL CARD
            ================================================== */}

            <div className="relative w-full max-w-md overflow-hidden rounded-[32px] border border-white/80 bg-white/95 shadow-2xl backdrop-blur-xl">

              {/* ==================================================
                  DECORATIVE CIRCLE 1
              ================================================== */}

              <motion.div
                animate={{
                  scale: [1, 1.15, 1],
                  rotate: [0, 10, 0],
                }}
                transition={{
                  duration: 6,
                  repeat: Infinity,
                }}
                className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-[#C6EBFD]/60"
              />

              {/* ==================================================
                  DECORATIVE CIRCLE 2
              ================================================== */}

              <motion.div
                animate={{
                  scale: [1, 1.1, 1],
                  x: [0, 10, 0],
                }}
                transition={{
                  duration: 5,
                  repeat: Infinity,
                }}
                className="absolute -bottom-20 -left-16 h-44 w-44 rounded-full bg-[#FCE2DA]/70"
              />

              {/* ==================================================
                  CLOSE BUTTON
              ================================================== */}

              <button
                type="button"
                onClick={handleClose}
                className="absolute right-5 top-5 z-20 flex h-9 w-9 items-center justify-center rounded-xl bg-white/80 text-[#9CA3AF] shadow-sm transition hover:bg-[#FCE2DA] hover:text-[#EB5757]"
                aria-label="Close income setup"
              >
                <FaTimes className="text-sm" />
              </button>

              {/* ==================================================
                  CONTENT
              ================================================== */}

              <div className="relative z-10 p-6 sm:p-8">

                {/* ==================================================
                    ICON
                ================================================== */}

                <motion.div
                  initial={{
                    opacity: 0,
                    y: -10,
                  }}
                  animate={{
                    opacity: 1,
                    y: 0,
                  }}
                  transition={{
                    delay: 0.1,
                  }}
                  className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7AACEB] to-[#EF99B4] text-2xl text-white shadow-lg"
                >
                  <FaMoneyBillWave />
                </motion.div>

                {/* ==================================================
                    HEADING
                ================================================== */}

                <div className="mt-5 text-center">

                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#7AACEB]">
                    Monthly Finance Setup ✨
                  </p>

                  <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#374151] sm:text-3xl">
                    Hi,{" "}
                    {user?.name?.split(" ")[0] ||
                      "there"}! 👋
                  </h2>

                  <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-[#6B7280]">
                    Tell us how much money you
                    receive each month so SpendWise
                    can calculate your spending,
                    savings and budget correctly.
                  </p>

                </div>

                {/* ==================================================
                    FORM
                ================================================== */}

                <form
                  onSubmit={handleSubmit}
                  className="mt-7"
                >

                  {/* ==================================================
                      INCOME LABEL
                  ================================================== */}

                  <label className="mb-2 block text-xs font-bold text-[#6B7280]">
                    Your Monthly Income
                  </label>

                  {/* ==================================================
                      INCOME INPUT
                  ================================================== */}

                  <div className="relative">

                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-extrabold text-[#7AACEB]">
                      ₹
                    </span>

                    <input
                      type="number"
                      value={income}
                      onChange={
                        handleIncomeChange
                      }
                      placeholder="Example: 10000"
                      min="1"
                      step="1"
                      autoFocus
                      disabled={isSaving}
                      className="w-full rounded-2xl border border-[#E5E7EB] bg-white px-4 py-4 pl-10 text-lg font-bold text-[#374151] outline-none placeholder:text-[#C4C7CD] focus:border-[#7AACEB] focus:ring-4 focus:ring-[#7AACEB]/10 disabled:cursor-not-allowed disabled:opacity-60"
                    />

                  </div>

                  {/* ==================================================
                      ERROR
                  ================================================== */}

                  {error && (
                    <motion.p
                      initial={{
                        opacity: 0,
                        y: -5,
                      }}
                      animate={{
                        opacity: 1,
                        y: 0,
                      }}
                      className="mt-2 rounded-xl bg-[#FCE2DA] px-3 py-2 text-xs font-semibold text-[#C85D7B]"
                    >
                      {error}
                    </motion.p>
                  )}

                  {/* ==================================================
                      INFORMATION CARD
                  ================================================== */}

                  <div className="mt-4 flex items-start gap-3 rounded-2xl bg-gradient-to-r from-[#E0FFFA] to-[#C6EBFD] p-4">

                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#7AACEB] shadow-sm">
                      <FaWallet className="text-sm" />
                    </div>

                    <div>

                      <p className="text-xs font-bold text-[#374151]">
                        Why do we need this?
                      </p>

                      <p className="mt-1 text-[11px] leading-5 text-[#6B7280]">
                        Your income helps SpendWise
                        calculate your available money,
                        spending percentage, budget and
                        savings progress.
                      </p>

                    </div>

                  </div>

                  {/* ==================================================
                      SAVE BUTTON
                  ================================================== */}

                  <motion.button
                    whileHover={{
                      scale: isSaving
                        ? 1
                        : 1.02,
                    }}
                    whileTap={{
                      scale: isSaving
                        ? 1
                        : 0.97,
                    }}
                    type="submit"
                    disabled={isSaving}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#7AACEB] to-[#9D8FE8] px-5 py-4 text-sm font-extrabold text-white shadow-lg disabled:cursor-not-allowed disabled:opacity-70"
                  >

                    {isSaving ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />

                        Saving...
                      </>
                    ) : (
                      <>
                        Save Monthly Income

                        <FaArrowRight className="text-xs" />
                      </>
                    )}

                  </motion.button>

                </form>

                {/* ==================================================
                    FOOTER
                ================================================== */}

                <p className="mt-4 text-center text-[10px] leading-4 text-[#9CA3AF]">
                  You can change your monthly income
                  anytime from the Income section.
                </p>

              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default IncomeSetupModal;