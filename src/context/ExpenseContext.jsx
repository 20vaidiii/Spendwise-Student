
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useAuth } from "./AuthContext";
import { addActivityLog } from "../utils/activityLogger";

const ExpenseContext = createContext(null);

const API_URL = "/api";

const INCOME_SOURCES = [
  "Parents / Family",
  "Part-time Work",
  "Scholarship",
  "Gift",
];

const TIME_ZONE = "Asia/Kolkata";

const getUserStorageKey = (userId) =>
  `spendwise_data_${userId}`;

const getDefaultUserData = () => ({
  monthlyIncome: 0,
  incomeSource: "Parents / Family",
  savingsGoal: 0,
  coins: 0,
  completedChallenges: [],
  streak: 0,
  badges: [],
  lastActivityDate: null,
});

// =========================================
// DATE HELPERS - INDIA TIME
// =========================================

const getIndiaDateParts = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  return {
    year: parts.find((p) => p.type === "year").value,
    month: parts.find((p) => p.type === "month").value,
    day: parts.find((p) => p.type === "day").value,
  };
};

const getToday = () => {
  const { year, month, day } = getIndiaDateParts();
  return `${year}-${month}-${day}`;
};

const getYesterday = () => {
  const date = new Date();
  date.setDate(date.getDate() - 1);

  const { year, month, day } = getIndiaDateParts(date);

  return `${year}-${month}-${day}`;
};

const getCurrentMonthKey = () => {
  const { year, month } = getIndiaDateParts();
  return `${year}-${month}`;
};

const normalizeExpenseDate = (value) => {
  if (!value) return getToday();

  if (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return value;
  }

  const parsedDate = new Date(value);

  if (Number.isNaN(parsedDate.getTime())) {
    return getToday();
  }

  const { year, month, day } =
    getIndiaDateParts(parsedDate);

  return `${year}-${month}-${day}`;
};

// =========================================
// NORMALIZE FINANCIAL DATA
// =========================================

const normalizeFinancialData = (data = {}) => ({
  monthlyIncome: Number(data.monthlyIncome) || 0,

  incomeSource: INCOME_SOURCES.includes(data.incomeSource)
    ? data.incomeSource
    : "Parents / Family",

  savingsGoal: Number(data.savingsGoal) || 0,

  coins: Number(data.coins) || 0,

  completedChallenges: Array.isArray(data.completedChallenges)
    ? data.completedChallenges
    : [],

  streak: Number(data.streak) || 0,

  badges: Array.isArray(data.badges)
    ? data.badges
    : [],

  lastActivityDate: data.lastActivityDate || null,
});

const hasSavedFinancialData = (data) =>
  Number(data.monthlyIncome) !== 0 ||
  Number(data.savingsGoal) !== 0 ||
  Number(data.coins) !== 0 ||
  Number(data.streak) !== 0 ||
  data.completedChallenges.length > 0 ||
  data.badges.length > 0 ||
  Boolean(data.lastActivityDate);

// =========================================
// NORMALIZE MONGODB EXPENSE
// =========================================

const normalizeExpense = (expense) => ({
  id: String(expense._id || expense.id),
  category: expense.category || "Other",
  amount: Number(expense.amount) || 0,
  description: expense.description || "",
  date: normalizeExpenseDate(expense.date),
  createdAt: expense.createdAt || new Date().toISOString(),
});

// =========================================
// AUTHENTICATED API REQUEST
// =========================================

const expenseRequest = async (url, options = {}) => {
  const token = localStorage.getItem("spendwise_token");

  if (!token) {
    throw new Error("Please login again.");
  }

  const response = await fetch(`${API_URL}${url}`, {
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

// =========================================
// PROVIDER
// =========================================

export const ExpenseProvider = ({ children }) => {
  const { user } = useAuth();

  const [monthlyIncome, setMonthlyIncome] = useState(0);
  const [incomeSource, setIncomeSource] = useState(
    "Parents / Family"
  );
  const [expenses, setExpenses] = useState([]);
  const [savingsGoal, setSavingsGoal] = useState(0);
  const [coins, setCoins] = useState(0);

  const [completedChallenges, setCompletedChallenges] =
    useState([]);

  const [streak, setStreak] = useState(0);
  const [badges, setBadges] = useState([]);
  const [lastActivityDate, setLastActivityDate] = useState(null);
  const [loadingData, setLoadingData] = useState(true);

  const saveQueueRef = useRef(Promise.resolve());
  const resetInProgressRef = useRef(false);
  const saveTimerRef = useRef(null);

  const lastSavedFinancialDataRef = useRef(null);

  // =========================================
  // RESET REACT STATE
  // =========================================

  const resetReactState = () => {
    const defaults = getDefaultUserData();

    setMonthlyIncome(defaults.monthlyIncome);
    setIncomeSource(defaults.incomeSource);
    setExpenses([]);
    setSavingsGoal(defaults.savingsGoal);
    setCoins(defaults.coins);
    setCompletedChallenges([]);
    setStreak(defaults.streak);
    setBadges([]);
    setLastActivityDate(defaults.lastActivityDate);
  };

  // =========================================
  // LOAD EXPENSES FROM MONGODB
  // =========================================

  const refreshExpenses = async () => {
    try {
      const response = await expenseRequest("/expenses");

      const serverExpenses = Array.isArray(response.expenses)
        ? response.expenses
        : [];

      const normalizedExpenses = serverExpenses.map(
        normalizeExpense
      );

      setExpenses(normalizedExpenses);

      return {
        success: true,
        expenses: normalizedExpenses,
      };
    } catch (error) {
      console.error("Expense refresh error:", error);

      return {
        success: false,
        message: error.message || "Unable to refresh expenses.",
      };
    }
  };

  // =========================================
  // LOAD FINANCIAL DATA AND EXPENSES
  // =========================================

  useEffect(() => {
    let cancelled = false;

    const loadUserData = async () => {
      setLoadingData(true);
      lastSavedFinancialDataRef.current = null;

      resetReactState();

      if (!user?.id) {
        setLoadingData(false);
        return;
      }

      const storageKey = getUserStorageKey(user.id);

      try {
        let localFinancialData = getDefaultUserData();

        // Read old localStorage data for migration only.
        try {
          const savedData = localStorage.getItem(storageKey);

          if (savedData) {
            localFinancialData = normalizeFinancialData(
              JSON.parse(savedData)
            );
          }
        } catch (localError) {
          console.error(
            "Could not read old financial data:",
            localError
          );
        }

        const financialResponse = await expenseRequest(
          "/user/financial-data"
        );

        if (cancelled) return;

        const serverFinancialData = normalizeFinancialData(
          financialResponse.financialData || {}
        );

        let finalFinancialData = serverFinancialData;

        // Migrate old data only when MongoDB has defaults.
        if (
          !hasSavedFinancialData(serverFinancialData) &&
          hasSavedFinancialData(localFinancialData)
        ) {
          try {
            const migrationResponse = await expenseRequest(
              "/user/financial-data",
              {
                method: "PUT",
                body: JSON.stringify(localFinancialData),
              }
            );

            finalFinancialData = normalizeFinancialData(
              migrationResponse.financialData ||
                localFinancialData
            );

            console.log(
              "Old financial data migrated to MongoDB."
            );
          } catch (migrationError) {
            console.error(
              "Financial data migration failed:",
              migrationError
            );

            finalFinancialData = localFinancialData;
          }
        }

        if (cancelled) return;

        setMonthlyIncome(finalFinancialData.monthlyIncome);
        setIncomeSource(finalFinancialData.incomeSource);
        setSavingsGoal(finalFinancialData.savingsGoal);
        setCoins(finalFinancialData.coins);

        setCompletedChallenges(
          finalFinancialData.completedChallenges
        );

        setStreak(finalFinancialData.streak);
        setBadges(finalFinancialData.badges);

        setLastActivityDate(
          finalFinancialData.lastActivityDate
        );

        const expenseResponse = await expenseRequest("/expenses");

        if (cancelled) return;

        const serverExpenses = Array.isArray(
          expenseResponse.expenses
        )
          ? expenseResponse.expenses
          : [];

        setExpenses(serverExpenses.map(normalizeExpense));

        console.log(
          `Loaded MongoDB financial data for ${user.email}`
        );
      } catch (error) {
        console.error("User data loading error:", error);

        if (!cancelled) {
          setExpenses([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingData(false);
        }
      }
    };

    loadUserData();

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // =========================================
  // SAVE FINANCIAL DATA TO MONGODB
  // =========================================

  useEffect(() => {
    if (
      !user?.id ||
      loadingData ||
      resetInProgressRef.current
    ) {
      return;
    }

    const financialData = {
      monthlyIncome,
      incomeSource,
      savingsGoal,
      coins,
      completedChallenges,
      streak,
      badges,
      lastActivityDate,
    };

    const financialDataKey = JSON.stringify(financialData);

    if (
      financialDataKey === lastSavedFinancialDataRef.current
    ) {
      return;
    }

    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null;

      if (resetInProgressRef.current) return;

      const savePromise = saveQueueRef.current
        .catch(() => {})
        .then(async () => {
          if (resetInProgressRef.current) return;

          await expenseRequest("/user/financial-data", {
            method: "PUT",
            body: JSON.stringify(financialData),
          });

          lastSavedFinancialDataRef.current = financialDataKey;

          window.dispatchEvent(
            new CustomEvent("spendwise-data-updated", {
              detail: { userId: user.id },
            })
          );
        });

      saveQueueRef.current = savePromise.catch((error) => {
        console.error(
          "MongoDB financial data saving error:",
          error
        );
      });
    }, 400);

    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [
    user?.id,
    loadingData,
    monthlyIncome,
    incomeSource,
    savingsGoal,
    coins,
    completedChallenges,
    streak,
    badges,
    lastActivityDate,
  ]);

  // =========================================
  // MONTHLY INCOME
  // =========================================

  const updateMonthlyIncome = (amount) => {
    const numericAmount = Number(amount);

    if (
      !Number.isFinite(numericAmount) ||
      numericAmount < 0
    ) {
      return false;
    }

    setMonthlyIncome(numericAmount);

    addActivityLog({
      user,
      type: "income",
      title: "Monthly Income Updated",
      message: `${user?.name || "Student"} updated monthly income to ₹${numericAmount.toLocaleString("en-IN")}.`,
      extra: { amount: numericAmount },
    });

    return true;
  };

  // =========================================
  // INCOME SOURCE
  // =========================================

  const updateIncomeSource = (source) => {
    if (!INCOME_SOURCES.includes(source)) {
      return false;
    }

    setIncomeSource(source);

    return true;
  };

  // =========================================
  // SAVE INCOME DETAILS - MONGODB
  // =========================================

  const updateIncomeDetails = async (amount, source) => {
    const numericAmount = Number(amount);

    if (
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      return {
        success: false,
        message: "Please enter a valid monthly income.",
      };
    }

    if (!INCOME_SOURCES.includes(source)) {
      return {
        success: false,
        message: "Please select a valid income source.",
      };
    }

    if (!user?.id) {
      return {
        success: false,
        message: "Please login again.",
      };
    }

    if (resetInProgressRef.current) {
      return {
        success: false,
        message: "Please wait until the current operation finishes.",
      };
    }

    const financialData = {
      monthlyIncome: numericAmount,
      incomeSource: source,
      savingsGoal,
      coins,
      completedChallenges,
      streak,
      badges,
      lastActivityDate,
    };

    const financialDataKey = JSON.stringify(financialData);

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }

    try {
      const savePromise = saveQueueRef.current
        .catch(() => {})
        .then(async () => {
          if (resetInProgressRef.current) {
            throw new Error("A reset is in progress.");
          }

          const response = await expenseRequest(
            "/user/financial-data",
            {
              method: "PUT",
              body: JSON.stringify(financialData),
            }
          );

          if (!response.success || !response.financialData) {
            throw new Error(
              response.message || "Unable to save income details."
            );
          }

          lastSavedFinancialDataRef.current = financialDataKey;

          window.dispatchEvent(
            new CustomEvent("spendwise-data-updated", {
              detail: { userId: user.id },
            })
          );

          return response;
        });

      saveQueueRef.current = savePromise.catch((error) => {
        console.error(
          "Income details saving error:",
          error
        );
      });

      const response = await savePromise;

      const savedData = normalizeFinancialData(
        response.financialData
      );

      setMonthlyIncome(savedData.monthlyIncome);
      setIncomeSource(savedData.incomeSource);

      addActivityLog({
        user,
        type: "income",
        title: "Monthly Income Updated",
        message: `${user?.name || "Student"} updated monthly income to ₹${numericAmount.toLocaleString("en-IN")}.`,
        extra: {
          amount: numericAmount,
          source,
        },
      });

      return {
        success: true,
        message: "Income details saved successfully.",
      };
    } catch (error) {
      console.error("Income details saving error:", error);

      return {
        success: false,
        message: error.message || "Unable to save income details.",
      };
    }
  };

  // =========================================
  // SAVINGS GOAL - EXISTING FUNCTION
  // =========================================

  const updateSavingsGoal = (amount) => {
    const numericAmount = Number(amount);

    if (
      !Number.isFinite(numericAmount) ||
      numericAmount < 0
    ) {
      return false;
    }

    setSavingsGoal(numericAmount);

    addActivityLog({
      user,
      type: "goal",
      title: "Savings Goal Updated",
      message: `${user?.name || "Student"} set a savings goal of ₹${numericAmount.toLocaleString("en-IN")}.`,
      extra: { amount: numericAmount },
    });

    return true;
  };

  // =========================================
  // SAVE SAVINGS GOAL - MONGODB CONFIRMED
  // =========================================

  const updateSavingsGoalDetails = async (amount) => {
    const numericAmount = Number(amount);

    if (
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      return {
        success: false,
        message: "Please enter a valid savings goal.",
      };
    }

    if (numericAmount > 100000000) {
      return {
        success: false,
        message: "Please enter a reasonable savings goal.",
      };
    }

    if (!user?.id) {
      return {
        success: false,
        message: "Please login again.",
      };
    }

    if (resetInProgressRef.current) {
      return {
        success: false,
        message: "Please wait until the current operation finishes.",
      };
    }

    const financialData = {
      monthlyIncome,
      incomeSource,
      savingsGoal: numericAmount,
      coins,
      completedChallenges,
      streak,
      badges,
      lastActivityDate,
    };

    const financialDataKey = JSON.stringify(financialData);

    // Cancel any pending automatic save.
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }

    try {
      // Serialize this save with all other financial-data saves.
      const savePromise = saveQueueRef.current
        .catch(() => {})
        .then(async () => {
          if (resetInProgressRef.current) {
            throw new Error("A reset is in progress.");
          }

          const response = await expenseRequest(
            "/user/financial-data",
            {
              method: "PUT",
              body: JSON.stringify(financialData),
            }
          );

          if (!response.success || !response.financialData) {
            throw new Error(
              response.message ||
                "Unable to save your savings goal."
            );
          }

          return response;
        });

      saveQueueRef.current = savePromise.catch((error) => {
        console.error(
          "Savings goal saving error:",
          error
        );
      });

      const response = await savePromise;

      const savedData = normalizeFinancialData(
        response.financialData
      );

      // Update React state only after MongoDB confirms success.
      setSavingsGoal(savedData.savingsGoal);

      // Update the saved-data marker using the actual returned data.
      const confirmedFinancialData = {
        monthlyIncome: savedData.monthlyIncome,
        incomeSource: savedData.incomeSource,
        savingsGoal: savedData.savingsGoal,
        coins: savedData.coins,
        completedChallenges: savedData.completedChallenges,
        streak: savedData.streak,
        badges: savedData.badges,
        lastActivityDate: savedData.lastActivityDate,
      };

      lastSavedFinancialDataRef.current = JSON.stringify(
        confirmedFinancialData
      );

      window.dispatchEvent(
        new CustomEvent("spendwise-data-updated", {
          detail: { userId: user.id },
        })
      );

      addActivityLog({
        user,
        type: "goal",
        title: "Savings Goal Updated",
        message: `${user?.name || "Student"} set a savings goal of ₹${savedData.savingsGoal.toLocaleString("en-IN")}.`,
        extra: {
          amount: savedData.savingsGoal,
        },
      });

      return {
        success: true,
        message: "Savings goal saved successfully.",
      };
    } catch (error) {
      console.error("Savings goal saving error:", error);

      return {
        success: false,
        message:
          error.message || "Unable to save your savings goal.",
      };
    }
  };

  // =========================================
  // COINS
  // =========================================

  const addCoins = (amount) => {
    const numericAmount = Number(amount);

    if (
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      return;
    }

    setCoins((previous) => previous + numericAmount);
  };

  // =========================================
  // REFRESH COINS FROM MONGODB
  // =========================================

  const refreshCoins = async () => {
    try {
      const data = await expenseRequest(
        "/user/financial-data"
      );

      const financialData = normalizeFinancialData(
        data.financialData || {}
      );

      setCoins(financialData.coins);

      return {
        success: true,
        coins: financialData.coins,
      };
    } catch (error) {
      console.error(
        "Failed to refresh coins from MongoDB:",
        error
      );

      return {
        success: false,
        message: error.message || "Unable to refresh coins.",
      };
    }
  };

  // =========================================
  // BADGES
  // =========================================

  const addBadge = (badge) => {
    if (!badge) return;

    setBadges((previous) => {
      if (previous.includes(badge)) return previous;

      addActivityLog({
        user,
        type: "achievement",
        title: "New Badge Earned",
        message: `${user?.name || "Student"} earned the "${badge}" badge.`,
        extra: { badge },
      });

      return [...previous, badge];
    });
  };

  const checkBadges = ({
    expenseCount,
    currentStreak,
    currentCoins,
  }) => {
    const possibleBadges = [
      [expenseCount >= 1, "First Expense"],
      [expenseCount >= 5, "Expense Tracker"],
      [expenseCount >= 10, "Money Manager"],
      [currentStreak >= 7, "7 Day Streak"],
      [currentStreak >= 14, "14 Day Streak"],
      [currentStreak >= 30, "30 Day Streak"],
      [currentCoins >= 100, "100 Coins"],
      [currentCoins >= 500, "500 Coins"],
    ];

    const newBadges = possibleBadges
      .filter(
        ([condition, name]) =>
          condition && !badges.includes(name)
      )
      .map(([, name]) => name);

    if (newBadges.length > 0) {
      setBadges((previous) => {
        const actuallyNew = newBadges.filter(
          (badge) => !previous.includes(badge)
        );

        actuallyNew.forEach((badge) => {
          addActivityLog({
            user,
            type: "achievement",
            title: "Badge Unlocked",
            message: `${user?.name || "Student"} unlocked the "${badge}" badge.`,
            extra: { badge },
          });
        });

        return [...previous, ...actuallyNew];
      });
    }
  };

  // =========================================
  // DAILY STREAK
  // =========================================

  const recordDailyActivity = () => {
    const today = getToday();
    const yesterday = getYesterday();

    if (lastActivityDate === today) return;

    const newStreak =
      lastActivityDate === yesterday ? streak + 1 : 1;

    setStreak(newStreak);
    setLastActivityDate(today);
    setCoins((previous) => previous + 5);

    addActivityLog({
      user,
      type: "achievement",
      title: "Daily Activity Recorded",
      message: `${user?.name || "Student"} maintained a ${newStreak}-day streak.`,
      extra: { streak: newStreak, rewardCoins: 5 },
    });

    const streakBadges = [
      { days: 7, name: "7 Day Streak" },
      { days: 14, name: "14 Day Streak" },
      { days: 30, name: "30 Day Streak" },
    ];

    setBadges((previous) => {
      const updated = [...previous];

      streakBadges.forEach(({ days, name }) => {
        if (newStreak >= days && !updated.includes(name)) {
          updated.push(name);

          addActivityLog({
            user,
            type: "achievement",
            title: "Streak Badge Unlocked",
            message: `${user?.name || "Student"} unlocked the "${name}" badge.`,
            extra: { badge: name },
          });
        }
      });

      return updated;
    });
  };

  // =========================================
  // ADD EXPENSE - MONGODB
  // =========================================

  const addExpense = async ({
    category,
    amount,
    description = "",
    date = "",
  }) => {
    const numericAmount = Number(amount);

    if (
      !category ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      return {
        success: false,
        message: "Please enter a valid expense.",
      };
    }

    if (!user?.id) {
      return {
        success: false,
        message: "Please login before adding an expense.",
      };
    }

    try {
      const expenseDate = date || getToday();

      const data = await expenseRequest("/expenses", {
        method: "POST",
        body: JSON.stringify({
          category: category.trim(),
          amount: numericAmount,
          description: description.trim(),
          date: expenseDate,
        }),
      });

      if (!data.expense) {
        throw new Error(
          "Server did not return the saved expense."
        );
      }

      const newExpense = normalizeExpense(data.expense);

      setExpenses((previous) => [
        newExpense,
        ...previous.filter(
          (item) => item.id !== newExpense.id
        ),
      ]);

      recordDailyActivity();
      setCoins((previous) => previous + 2);

      addActivityLog({
        user,
        type: "expense",
        title: "New Expense Added",
        message: `${user?.name || "Student"} added a ₹${numericAmount.toLocaleString("en-IN")} expense for ${category.trim()}.`,
        extra: {
          expenseId: newExpense.id,
          category: newExpense.category,
          amount: newExpense.amount,
          description: newExpense.description,
          date: newExpense.date,
        },
      });

      return {
        success: true,
        message: "Expense added successfully.",
        expense: newExpense,
      };
    } catch (error) {
      console.error("MongoDB expense saving error:", error);

      return {
        success: false,
        message: error.message || "Unable to save expense.",
      };
    }
  };

  // =========================================
  // UPDATE EXPENSE - MONGODB
  // =========================================

  const updateExpense = async (expenseId, updatedData) => {
    if (!expenseId) {
      return {
        success: false,
        message: "Expense ID is missing.",
      };
    }

    const numericAmount = Number(updatedData.amount);

    if (
      !updatedData.category ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      return {
        success: false,
        message: "Please enter a valid category and amount.",
      };
    }

    if (!user?.id) {
      return {
        success: false,
        message: "Please login before updating an expense.",
      };
    }

    try {
      const data = await expenseRequest(
        `/expenses/${expenseId}`,
        {
          method: "PUT",
          body: JSON.stringify({
            category: updatedData.category.trim(),
            amount: numericAmount,
            description: (
              updatedData.description || ""
            ).trim(),
            date: updatedData.date || getToday(),
          }),
        }
      );

      const updatedServerExpense =
        data.expense || data.updatedExpense;

      if (!updatedServerExpense) {
        throw new Error(
          "Server did not return the updated expense."
        );
      }

      const updatedExpense = normalizeExpense(
        updatedServerExpense
      );

      setExpenses((previous) =>
        previous.map((expense) =>
          String(expense.id) === String(expenseId)
            ? updatedExpense
            : expense
        )
      );

      addActivityLog({
        user,
        type: "expense",
        title: "Expense Updated",
        message: `${user?.name || "Student"} updated an expense to ₹${numericAmount.toLocaleString("en-IN")}.`,
        extra: {
          expenseId,
          category: updatedExpense.category,
          amount: updatedExpense.amount,
          description: updatedExpense.description,
          date: updatedExpense.date,
        },
      });

      return {
        success: true,
        message: "Expense updated successfully.",
        expense: updatedExpense,
      };
    } catch (error) {
      console.error("MongoDB expense update error:", error);

      return {
        success: false,
        message: error.message || "Unable to update expense.",
      };
    }
  };

  // =========================================
  // DELETE EXPENSE - MONGODB
  // =========================================

  const deleteExpense = async (expenseId) => {
    const expense = expenses.find(
      (item) => String(item.id) === String(expenseId)
    );

    if (!expense) {
      return {
        success: false,
        message: "Expense not found.",
      };
    }

    try {
      await expenseRequest(`/expenses/${expenseId}`, {
        method: "DELETE",
      });

      setExpenses((previous) =>
        previous.filter(
          (item) => String(item.id) !== String(expenseId)
        )
      );

      addActivityLog({
        user,
        type: "expense",
        title: "Expense Deleted",
        message: `${user?.name || "Student"} deleted a ₹${Number(expense.amount || 0).toLocaleString("en-IN")} ${expense.category || "expense"}.`,
        extra: {
          expenseId,
          category: expense.category,
          amount: expense.amount,
          date: expense.date,
        },
      });

      return {
        success: true,
        message: "Expense deleted successfully.",
      };
    } catch (error) {
      console.error("MongoDB expense deletion error:", error);

      return {
        success: false,
        message: error.message || "Unable to delete expense.",
      };
    }
  };

  // =========================================
  // CLEAR ALL EXPENSES
  // =========================================

  const clearExpenses = async () => {
    if (expenses.length === 0) {
      return {
        success: true,
        message: "No expenses to delete.",
      };
    }

    const previousExpenses = [...expenses];

    for (const expense of previousExpenses) {
      const result = await deleteExpense(expense.id);

      if (!result.success) {
        return result;
      }
    }

    addActivityLog({
      user,
      type: "expense",
      title: "All Expenses Cleared",
      message: `${user?.name || "Student"} cleared ${previousExpenses.length} expense records.`,
      extra: { deletedCount: previousExpenses.length },
    });

    return {
      success: true,
      message: "All expenses deleted successfully.",
    };
  };

  // =========================================
  // TOTAL EXPENSES - ALL TIME
  // =========================================

  const totalExpenses = useMemo(
    () =>
      expenses.reduce(
        (total, expense) =>
          total + Number(expense.amount || 0),
        0
      ),
    [expenses]
  );

  // =========================================
  // MONTHLY EXPENSES - CURRENT INDIA MONTH
  // =========================================

  const monthlyExpenses = useMemo(() => {
    const currentMonth = getCurrentMonthKey();

    return expenses.reduce((total, expense) => {
      if (!expense.date) return total;

      const expenseMonth = expense.date.slice(0, 7);

      if (expenseMonth !== currentMonth) {
        return total;
      }

      return total + Number(expense.amount || 0);
    }, 0);
  }, [expenses]);

  // =========================================
  // CURRENT SAVINGS
  // =========================================

  const currentSavings = useMemo(
    () =>
      Math.max(
        Number(monthlyIncome) - monthlyExpenses,
        0
      ),
    [monthlyIncome, monthlyExpenses]
  );

  // =========================================
  // SAVINGS PERCENTAGE
  // =========================================

  const savingsPercentage = useMemo(
    () =>
      savingsGoal <= 0
        ? 0
        : Math.min(
            (currentSavings / savingsGoal) * 100,
            100
          ),
    [currentSavings, savingsGoal]
  );

  // =========================================
  // EXPENSE COUNT AND AVERAGE
  // =========================================

  const expenseCount = expenses.length;

  const averageExpense = useMemo(
    () =>
      expenses.length === 0
        ? 0
        : totalExpenses / expenses.length,
    [expenses, totalExpenses]
  );

  // =========================================
  // CATEGORY DATA
  // =========================================

  const categoryData = useMemo(() => {
    const categoryTotals = {};

    expenses.forEach((expense) => {
      const category = expense.category || "Other";

      categoryTotals[category] =
        (categoryTotals[category] || 0) +
        Number(expense.amount || 0);
    });

    return Object.entries(categoryTotals).map(
      ([category, amount]) => ({
        category,
        amount,
      })
    );
  }, [expenses]);

  const highestSpendingCategory = useMemo(() => {
    if (categoryData.length === 0) return null;

    return categoryData.reduce((highest, current) =>
      current.amount > highest.amount ? current : highest
    );
  }, [categoryData]);

  // =========================================
  // SPENDING SCORE
  // =========================================

  const spendingScore = useMemo(() => {
    if (monthlyIncome <= 0) return 0;

    const ratio = monthlyExpenses / monthlyIncome;

    if (ratio <= 0.3) return 100;
    if (ratio <= 0.5) return 90;
    if (ratio <= 0.7) return 75;
    if (ratio <= 0.85) return 60;
    if (ratio <= 1) return 40;

    return 20;
  }, [monthlyIncome, monthlyExpenses]);

  // =========================================
  // MONTHLY CHART DATA
  // =========================================

  const monthlyChartData = useMemo(() => {
    const monthlyTotals = {};

    expenses.forEach((expense) => {
      if (!expense.date) return;

      const monthKey = expense.date.slice(0, 7);

      const monthDate = new Date(`${monthKey}-01T00:00:00`);

      if (Number.isNaN(monthDate.getTime())) return;

      const month = monthDate.toLocaleString("en-US", {
        month: "short",
        timeZone: TIME_ZONE,
      });

      monthlyTotals[month] =
        (monthlyTotals[month] || 0) +
        Number(expense.amount || 0);
    });

    return Object.entries(monthlyTotals).map(
      ([month, amount]) => ({
        month,
        amount,
      })
    );
  }, [expenses]);

  // =========================================
  // CHALLENGES
  // =========================================

  const completeChallenge = (challengeId) => {
    if (
      !challengeId ||
      completedChallenges.includes(challengeId)
    ) {
      return;
    }

    setCompletedChallenges((previous) => [
      ...previous,
      challengeId,
    ]);

    setCoins((previous) => previous + 25);

    recordDailyActivity();

    addActivityLog({
      user,
      type: "achievement",
      title: "Daily Challenge Completed",
      message: `${user?.name || "Student"} completed challenge #${challengeId} and earned 25 coins.`,
      extra: {
        challengeId,
        rewardCoins: 25,
      },
    });
  };

  // =========================================
  // MANUAL STREAK UPDATE
  // =========================================

  const updateStreak = (value) => {
    const numericValue = Number(value);

    if (
      !Number.isFinite(numericValue) ||
      numericValue < 0
    ) {
      return;
    }

    setStreak(numericValue);

    addActivityLog({
      user,
      type: "achievement",
      title: "Streak Updated",
      message: `${user?.name || "Student"} updated their streak to ${numericValue} days.`,
      extra: { streak: numericValue },
    });
  };

  // =========================================
  // RESET USER DATA - MONGODB
  // =========================================

  const resetUserData = async () => {
    if (!user?.id) {
      throw new Error("Please login again.");
    }

    if (resetInProgressRef.current) {
      throw new Error("A reset is already in progress.");
    }

    resetInProgressRef.current = true;

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }

    try {
      await saveQueueRef.current.catch(() => {});

      const response = await expenseRequest(
        "/user/reset-financial-data",
        {
          method: "DELETE",
        }
      );

      if (!response.success) {
        throw new Error(
          response.message || "Unable to reset financial data."
        );
      }

      lastSavedFinancialDataRef.current = null;

      localStorage.removeItem(getUserStorageKey(user.id));

      localStorage.removeItem(
        `spendwise_goals_${user.id}`
      );

      resetReactState();

      await addActivityLog({
        user,
        type: "other",
        title: "Financial Data Reset",
        message: `${user?.name || "Student"} reset their SpendWise financial data.`,
        extra: {
          reset: true,
          deletedExpenses: response.deletedExpenses || 0,
          deletedGoals: response.deletedGoals || 0,
        },
      });

      window.dispatchEvent(
        new CustomEvent("spendwise-data-updated", {
          detail: { userId: user.id },
        })
      );

      return {
        success: true,
        message: "Financial data reset successfully.",
        deletedExpenses: response.deletedExpenses || 0,
        deletedGoals: response.deletedGoals || 0,
      };
    } catch (error) {
      console.error("Financial data reset failed:", error);
      throw error;
    } finally {
      resetInProgressRef.current = false;
    }
  };

  // =========================================
  // CONTEXT VALUE
  // =========================================

  const value = {
    user,
    loadingData,

    monthlyIncome,
    updateMonthlyIncome,
    setMonthlyIncome,

    incomeSource,
    updateIncomeSource,
    setIncomeSource,

    updateIncomeDetails,

    expenses,
    addExpense,
    updateExpense,
    deleteExpense,
    clearExpenses,
    refreshExpenses,

    savingsGoal,
    updateSavingsGoal,
    updateSavingsGoalDetails,
    setSavingsGoal,

    totalExpenses,
    monthlyExpenses,
    currentSavings,
    savingsPercentage,
    expenseCount,
    averageExpense,

    categoryData,
    highestSpendingCategory,
    spendingScore,
    monthlyChartData,

    coins,
    addCoins,
    refreshCoins,

    completedChallenges,
    completeChallenge,

    streak,
    updateStreak,

    badges,
    addBadge,

    lastActivityDate,
    recordDailyActivity,
    checkBadges,

    resetUserData,
  };

  return (
    <ExpenseContext.Provider value={value}>
      {children}
    </ExpenseContext.Provider>
  );
};

// =========================================
// CUSTOM HOOK
// =========================================

export const useExpenses = () => {
  const context = useContext(ExpenseContext);

  if (!context) {
    throw new Error(
      "useExpenses must be used inside an ExpenseProvider."
    );
  }

  return context;
};
