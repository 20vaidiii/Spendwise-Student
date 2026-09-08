import {
    createContext,
    useContext,
    useEffect,
    useMemo,
    useState,
  } from "react";
  
  import { useAuth } from "./AuthContext";
  
  const ExpenseContext = createContext(null);
  
  // ======================================================
  // USER-SPECIFIC STORAGE
  // ======================================================
  
  const getUserStorageKey = (userId) => {
    return `spendwise_data_${userId}`;
  };
  
  // ======================================================
  // ACTIVITY LOG STORAGE
  // ======================================================
  
  const ACTIVITY_LOG_KEY = "spendwise_activity_logs";
  
  // ======================================================
  // ADD ACTIVITY LOG
  // ======================================================
  
  const addActivityLog = ({
    user,
    type,
    title,
    message,
    extra = {},
  }) => {
    if (!user?.id) {
      return;
    }
  
    const newLog = {
      id:
        typeof crypto !== "undefined" &&
        crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random()}`,
  
      type,
  
      title,
  
      message,
  
      studentId: user.id,
  
      studentName:
        user.name || "Unknown Student",
  
      email:
        user.email || "",
  
      timestamp:
        new Date().toISOString(),
  
      ...extra,
    };
  
    try {
      const existingLogs =
        JSON.parse(
          localStorage.getItem(
            ACTIVITY_LOG_KEY
          )
        ) || [];
  
      const updatedLogs = [
        newLog,
        ...existingLogs,
      ].slice(0, 1000);
  
      localStorage.setItem(
        ACTIVITY_LOG_KEY,
        JSON.stringify(updatedLogs)
      );
  
      window.dispatchEvent(
        new CustomEvent(
          "spendwise-activity-updated",
          {
            detail: {
              userId: user.id,
              activity: newLog,
            },
          }
        )
      );
    } catch (error) {
      console.error(
        "Failed to save activity log:",
        error
      );
    }
  };
  
  // ======================================================
  // DEFAULT DATA
  // ======================================================
  
  const getDefaultUserData = () => ({
    monthlyIncome: 0,
    expenses: [],
    budget: 0,
    savingsGoal: 0,
  
    coins: 0,
    completedChallenges: [],
  
    streak: 0,
    badges: [],
  
    lastActivityDate: null,
  });
  
  // ======================================================
  // DATE HELPERS
  // ======================================================
  
  const getToday = () => {
    return new Date()
      .toISOString()
      .split("T")[0];
  };
  
  const getYesterday = () => {
    const date = new Date();
  
    date.setDate(
      date.getDate() - 1
    );
  
    return date
      .toISOString()
      .split("T")[0];
  };
  
  // ======================================================
  // EXPENSE PROVIDER
  // ======================================================
  
  export const ExpenseProvider = ({
    children,
  }) => {
    const { user } = useAuth();
  
    // ====================================================
    // BASIC FINANCIAL DATA
    // ====================================================
  
    const [monthlyIncome, setMonthlyIncome] =
      useState(0);
  
    const [expenses, setExpenses] =
      useState([]);
  
    const [budget, setBudget] =
      useState(0);
  
    const [savingsGoal, setSavingsGoal] =
      useState(0);
  
    // ====================================================
    // GAMIFICATION
    // ====================================================
  
    const [coins, setCoins] =
      useState(0);
  
    const [
      completedChallenges,
      setCompletedChallenges,
    ] = useState([]);
  
    const [streak, setStreak] =
      useState(0);
  
    const [badges, setBadges] =
      useState([]);
  
    const [
      lastActivityDate,
      setLastActivityDate,
    ] = useState(null);
  
    // ====================================================
    // LOADING
    // ====================================================
  
    const [loadingData, setLoadingData] =
      useState(true);
  
    // ====================================================
    // RESET REACT STATE
    // ====================================================
  
    const resetReactState = () => {
      const defaultData =
        getDefaultUserData();
  
      setMonthlyIncome(
        defaultData.monthlyIncome
      );
  
      setExpenses([]);
  
      setBudget(
        defaultData.budget
      );
  
      setSavingsGoal(
        defaultData.savingsGoal
      );
  
      setCoins(
        defaultData.coins
      );
  
      setCompletedChallenges([]);
  
      setStreak(
        defaultData.streak
      );
  
      setBadges([]);
  
      setLastActivityDate(
        defaultData.lastActivityDate
      );
    };
  
    // ====================================================
    // LOAD CURRENT USER DATA
    // ====================================================
  
    useEffect(() => {
      let cancelled = false;
  
      const loadUserData = () => {
        setLoadingData(true);
  
        // ------------------------------------------------
        // NO USER
        // ------------------------------------------------
  
        if (!user?.id) {
          resetReactState();
  
          setLoadingData(false);
  
          return;
        }
  
        // ------------------------------------------------
        // RESET OLD USER DATA FIRST
        // ------------------------------------------------
  
        resetReactState();
  
        const storageKey =
          getUserStorageKey(user.id);
  
        try {
          const savedData =
            localStorage.getItem(
              storageKey
            );
  
          // ------------------------------------------------
          // EXISTING USER
          // ------------------------------------------------
  
          if (savedData) {
            const parsedData =
              JSON.parse(savedData);
  
            if (cancelled) {
              return;
            }
  
            setMonthlyIncome(
              Number(
                parsedData.monthlyIncome
              ) || 0
            );
  
            setExpenses(
              Array.isArray(
                parsedData.expenses
              )
                ? parsedData.expenses
                : []
            );
  
            setBudget(
              Number(
                parsedData.budget
              ) || 0
            );
  
            setSavingsGoal(
              Number(
                parsedData.savingsGoal
              ) || 0
            );
  
            setCoins(
              Number(
                parsedData.coins
              ) || 0
            );
  
            setCompletedChallenges(
              Array.isArray(
                parsedData.completedChallenges
              )
                ? parsedData.completedChallenges
                : []
            );
  
            setStreak(
              Number(
                parsedData.streak
              ) || 0
            );
  
            setBadges(
              Array.isArray(
                parsedData.badges
              )
                ? parsedData.badges
                : []
            );
  
            setLastActivityDate(
              parsedData.lastActivityDate ||
                null
            );
  
            console.log(
              `Loaded SpendWise data for user: ${user.email}`
            );
          }
  
          // ------------------------------------------------
          // NEW USER
          // ------------------------------------------------
  
          else {
            const defaultData =
              getDefaultUserData();
  
            if (cancelled) {
              return;
            }
  
            setMonthlyIncome(0);
  
            setExpenses([]);
  
            setBudget(0);
  
            setSavingsGoal(0);
  
            setCoins(0);
  
            setCompletedChallenges([]);
  
            setStreak(0);
  
            setBadges([]);
  
            setLastActivityDate(null);
  
            localStorage.setItem(
              storageKey,
              JSON.stringify(defaultData)
            );
  
            console.log(
              `Created fresh SpendWise data for user: ${user.email}`
            );
          }
        } catch (error) {
          console.error(
            "Failed to load user financial data:",
            error
          );
  
          if (!cancelled) {
            resetReactState();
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
  
    // ====================================================
    // SAVE CURRENT USER DATA
    // ====================================================
  
    useEffect(() => {
      if (
        !user?.id ||
        loadingData
      ) {
        return;
      }
  
      const storageKey =
        getUserStorageKey(user.id);
  
      const userData = {
        monthlyIncome,
  
        expenses,
  
        budget,
  
        savingsGoal,
  
        coins,
  
        completedChallenges,
  
        streak,
  
        badges,
  
        lastActivityDate,
      };
  
      try {
        localStorage.setItem(
          storageKey,
          JSON.stringify(userData)
        );
  
        // Admin dashboard refresh
        window.dispatchEvent(
          new CustomEvent(
            "spendwise-data-updated",
            {
              detail: {
                userId: user.id,
              },
            }
          )
        );
      } catch (error) {
        console.error(
          "Failed to save user financial data:",
          error
        );
      }
    }, [
      user?.id,
      loadingData,
      monthlyIncome,
      expenses,
      budget,
      savingsGoal,
      coins,
      completedChallenges,
      streak,
      badges,
      lastActivityDate,
    ]);
  
    // ====================================================
    // MONTHLY INCOME
    // ====================================================
  
    const updateMonthlyIncome = (
      amount
    ) => {
      const numericAmount =
        Number(amount);
  
      if (
        Number.isNaN(
          numericAmount
        ) ||
        numericAmount < 0
      ) {
        return false;
      }
  
      setMonthlyIncome(
        numericAmount
      );
  
      addActivityLog({
        user,
  
        type: "income",
  
        title:
          "Monthly Income Updated",
  
        message:
          `${user?.name || "Student"} updated monthly income to ₹${numericAmount.toLocaleString(
            "en-IN"
          )}.`,
  
        extra: {
          amount: numericAmount,
        },
      });
  
      return true;
    };
  
    // ====================================================
    // BUDGET
    // ====================================================
  
    const updateBudget = (
      amount
    ) => {
      const numericAmount =
        Number(amount);
  
      if (
        Number.isNaN(
          numericAmount
        ) ||
        numericAmount < 0
      ) {
        return false;
      }
  
      setBudget(
        numericAmount
      );
  
      addActivityLog({
        user,
  
        type: "budget",
  
        title:
          "Budget Updated",
  
        message:
          `${user?.name || "Student"} set a monthly budget of ₹${numericAmount.toLocaleString(
            "en-IN"
          )}.`,
  
        extra: {
          amount: numericAmount,
        },
      });
  
      return true;
    };
  
    // ====================================================
    // SAVINGS GOAL
    // ====================================================
  
    const updateSavingsGoal = (
      amount
    ) => {
      const numericAmount =
        Number(amount);
  
      if (
        Number.isNaN(
          numericAmount
        ) ||
        numericAmount < 0
      ) {
        return false;
      }
  
      setSavingsGoal(
        numericAmount
      );
  
      addActivityLog({
        user,
  
        type: "goal",
  
        title:
          "Savings Goal Updated",
  
        message:
          `${user?.name || "Student"} set a savings goal of ₹${numericAmount.toLocaleString(
            "en-IN"
          )}.`,
  
        extra: {
          amount: numericAmount,
        },
      });
  
      return true;
    };
  
    // ====================================================
    // ADD COINS
    // ====================================================
  
    const addCoins = (
      amount
    ) => {
      const numericAmount =
        Number(amount);
  
      if (
        Number.isNaN(
          numericAmount
        ) ||
        numericAmount <= 0
      ) {
        return;
      }
  
      setCoins(
        (previousCoins) =>
          previousCoins +
          numericAmount
      );
    };
  
    // ====================================================
    // ADD BADGE
    // ====================================================
  
    const addBadge = (
      badge
    ) => {
      if (!badge) {
        return;
      }
  
      setBadges(
        (previousBadges) => {
          if (
            previousBadges.includes(
              badge
            )
          ) {
            return previousBadges;
          }
  
          const updatedBadges = [
            ...previousBadges,
            badge,
          ];
  
          addActivityLog({
            user,
  
            type: "achievement",
  
            title:
              "New Badge Earned",
  
            message:
              `${user?.name || "Student"} earned the "${badge}" badge.`,
  
            extra: {
              badge,
            },
          });
  
          return updatedBadges;
        }
      );
    };
  
    // ====================================================
    // AUTOMATIC BADGE CHECK
    // ====================================================
  
    const checkBadges = ({
      expenseCount,
      currentStreak,
      currentCoins,
    }) => {
      const newBadges = [];
  
      if (
        expenseCount >= 1 &&
        !badges.includes(
          "First Expense"
        )
      ) {
        newBadges.push(
          "First Expense"
        );
      }
  
      if (
        expenseCount >= 5 &&
        !badges.includes(
          "Expense Tracker"
        )
      ) {
        newBadges.push(
          "Expense Tracker"
        );
      }
  
      if (
        expenseCount >= 10 &&
        !badges.includes(
          "Money Manager"
        )
      ) {
        newBadges.push(
          "Money Manager"
        );
      }
  
      if (
        currentStreak >= 7 &&
        !badges.includes(
          "7 Day Streak"
        )
      ) {
        newBadges.push(
          "7 Day Streak"
        );
      }
  
      if (
        currentStreak >= 14 &&
        !badges.includes(
          "14 Day Streak"
        )
      ) {
        newBadges.push(
          "14 Day Streak"
        );
      }
  
      if (
        currentStreak >= 30 &&
        !badges.includes(
          "30 Day Streak"
        )
      ) {
        newBadges.push(
          "30 Day Streak"
        );
      }
  
      if (
        currentCoins >= 100 &&
        !badges.includes(
          "100 Coins"
        )
      ) {
        newBadges.push(
          "100 Coins"
        );
      }
  
      if (
        currentCoins >= 500 &&
        !badges.includes(
          "500 Coins"
        )
      ) {
        newBadges.push(
          "500 Coins"
        );
      }
  
      if (
        newBadges.length > 0
      ) {
        setBadges(
          (previousBadges) => {
            const actuallyNew =
              newBadges.filter(
                (badge) =>
                  !previousBadges.includes(
                    badge
                  )
              );
  
            if (
              actuallyNew.length ===
              0
            ) {
              return previousBadges;
            }
  
            actuallyNew.forEach(
              (badge) => {
                addActivityLog({
                  user,
  
                  type:
                    "achievement",
  
                  title:
                    "Badge Unlocked",
  
                  message:
                    `${user?.name || "Student"} unlocked the "${badge}" badge.`,
  
                  extra: {
                    badge,
                  },
                });
              }
            );
  
            return [
              ...previousBadges,
              ...actuallyNew,
            ];
          }
        );
      }
    };
  
    // ====================================================
    // UPDATE DAILY STREAK
    // ====================================================
  
    const recordDailyActivity = () => {
      const today =
        getToday();
  
      const yesterday =
        getYesterday();
  
      // Already active today
      if (
        lastActivityDate ===
        today
      ) {
        return;
      }
  
      let newStreak = 1;
  
      if (
        lastActivityDate ===
        yesterday
      ) {
        newStreak =
          streak + 1;
      }
  
      setStreak(
        newStreak
      );
  
      setLastActivityDate(
        today
      );
  
      setCoins(
        (previousCoins) =>
          previousCoins + 5
      );
  
      addActivityLog({
        user,
  
        type: "achievement",
  
        title:
          "Daily Activity Recorded",
  
        message:
          `${user?.name || "Student"} maintained a ${newStreak}-day streak.`,
  
        extra: {
          streak: newStreak,
          rewardCoins: 5,
        },
      });
  
      setBadges(
        (previousBadges) => {
          const updatedBadges = [
            ...previousBadges,
          ];
  
          const streakBadges = [
            {
              days: 7,
              name: "7 Day Streak",
            },
            {
              days: 14,
              name: "14 Day Streak",
            },
            {
              days: 30,
              name: "30 Day Streak",
            },
          ];
  
          streakBadges.forEach(
            ({
              days,
              name,
            }) => {
              if (
                newStreak >= days &&
                !updatedBadges.includes(
                  name
                )
              ) {
                updatedBadges.push(
                  name
                );
  
                addActivityLog({
                  user,
  
                  type:
                    "achievement",
  
                  title:
                    "Streak Badge Unlocked",
  
                  message:
                    `${user?.name || "Student"} unlocked the "${name}" badge.`,
  
                  extra: {
                    badge: name,
                  },
                });
              }
            }
          );
  
          return updatedBadges;
        }
      );
    };
  
    // ====================================================
    // ADD EXPENSE
    // ====================================================
  
    const addExpense = ({
      category,
      amount,
      description = "",
      date = "",
    }) => {
      const numericAmount =
        Number(amount);
  
      if (
        !category ||
        Number.isNaN(
          numericAmount
        ) ||
        numericAmount <= 0
      ) {
        return {
          success: false,
  
          message:
            "Please enter a valid expense.",
        };
      }
  
      const newExpense = {
        id:
          typeof crypto !==
            "undefined" &&
          crypto.randomUUID
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random()}`,
  
        category:
          category.trim(),
  
        amount:
          numericAmount,
  
        description:
          description.trim(),
  
        date:
          date ||
          new Date()
            .toISOString()
            .split("T")[0],
  
        createdAt:
          new Date().toISOString(),
      };
  
      // Add expense
      setExpenses(
        (previousExpenses) => [
          newExpense,
          ...previousExpenses,
        ]
      );
  
      // Daily activity
      recordDailyActivity();
  
      // Expense tracking reward
      setCoins(
        (previousCoins) =>
          previousCoins + 2
      );
  
      // Activity log
      addActivityLog({
        user,
  
        type: "expense",
  
        title:
          "New Expense Added",
  
        message:
          `${user?.name || "Student"} added a ₹${numericAmount.toLocaleString(
            "en-IN"
          )} expense for ${category.trim()}.`,
  
        extra: {
          expenseId:
            newExpense.id,
  
          category:
            newExpense.category,
  
          amount:
            newExpense.amount,
  
          description:
            newExpense.description,
  
          date:
            newExpense.date,
        },
      });
  
      return {
        success: true,
  
        message:
          "Expense added successfully.",
      };
    };
  
    // ====================================================
    // DELETE EXPENSE
    // ====================================================
  
    const deleteExpense = (
      expenseId
    ) => {
      let deletedExpense =
        null;
  
      setExpenses(
        (previousExpenses) => {
          deletedExpense =
            previousExpenses.find(
              (expense) =>
                expense.id ===
                expenseId
            );
  
          return previousExpenses.filter(
            (expense) =>
              expense.id !==
              expenseId
          );
        }
      );
  
      if (deletedExpense) {
        addActivityLog({
          user,
  
          type: "expense",
  
          title:
            "Expense Deleted",
  
          message:
            `${user?.name || "Student"} deleted a ₹${Number(
              deletedExpense.amount || 0
            ).toLocaleString(
              "en-IN"
            )} ${deletedExpense.category || "expense"}.`,
  
          extra: {
            expenseId,
  
            category:
              deletedExpense.category,
  
            amount:
              deletedExpense.amount,
  
            date:
              deletedExpense.date,
          },
        });
      }
    };
  
    // ====================================================
    // CLEAR EXPENSES
    // ====================================================
  
    const clearExpenses = () => {
      if (
        expenses.length === 0
      ) {
        return;
      }
  
      const deletedCount =
        expenses.length;
  
      setExpenses([]);
  
      addActivityLog({
        user,
  
        type: "expense",
  
        title:
          "All Expenses Cleared",
  
        message:
          `${user?.name || "Student"} cleared ${deletedCount} expense records.`,
  
        extra: {
          deletedCount,
        },
      });
    };
  
    // ====================================================
    // TOTAL EXPENSES
    // ====================================================
  
    const totalExpenses =
      useMemo(() => {
        return expenses.reduce(
          (
            total,
            expense
          ) =>
            total +
            Number(
              expense.amount || 0
            ),
          0
        );
      }, [expenses]);
  
    // ====================================================
    // CURRENT SAVINGS
    // ====================================================
  
    const currentSavings =
      useMemo(() => {
        return Math.max(
          Number(
            monthlyIncome
          ) -
            totalExpenses,
          0
        );
      }, [
        monthlyIncome,
        totalExpenses,
      ]);
  
    // ====================================================
    // REMAINING BUDGET
    // ====================================================
  
    const remainingBudget =
      useMemo(() => {
        return Math.max(
          Number(budget) -
            totalExpenses,
          0
        );
      }, [
        budget,
        totalExpenses,
      ]);
  
    // ====================================================
    // BUDGET PERCENTAGE
    // ====================================================
  
    const budgetPercentage =
      useMemo(() => {
        if (budget <= 0) {
          return 0;
        }
  
        return Math.min(
          (totalExpenses /
            budget) *
            100,
          100
        );
      }, [
        budget,
        totalExpenses,
      ]);
  
    // ====================================================
    // SAVINGS PERCENTAGE
    // ====================================================
  
    const savingsPercentage =
      useMemo(() => {
        if (
          savingsGoal <= 0
        ) {
          return 0;
        }
  
        return Math.min(
          (currentSavings /
            savingsGoal) *
            100,
          100
        );
      }, [
        currentSavings,
        savingsGoal,
      ]);
  
    // ====================================================
    // EXPENSE COUNT
    // ====================================================
  
    const expenseCount =
      expenses.length;
  
    // ====================================================
    // AVERAGE EXPENSE
    // ====================================================
  
    const averageExpense =
      useMemo(() => {
        if (
          expenses.length ===
          0
        ) {
          return 0;
        }
  
        return (
          totalExpenses /
          expenses.length
        );
      }, [
        expenses,
        totalExpenses,
      ]);
  
    // ====================================================
    // CATEGORY DATA
    // ====================================================
  
    const categoryData =
      useMemo(() => {
        const categoryTotals =
          {};
  
        expenses.forEach(
          (expense) => {
            const category =
              expense.category ||
              "Other";
  
            if (
              !categoryTotals[
                category
              ]
            ) {
              categoryTotals[
                category
              ] = 0;
            }
  
            categoryTotals[
              category
            ] += Number(
              expense.amount || 0
            );
          }
        );
  
        return Object.entries(
          categoryTotals
        ).map(
          ([
            category,
            amount,
          ]) => ({
            category,
            amount,
          })
        );
      }, [expenses]);
  
    // ====================================================
    // HIGHEST SPENDING CATEGORY
    // ====================================================
  
    const highestSpendingCategory =
      useMemo(() => {
        if (
          categoryData.length ===
          0
        ) {
          return null;
        }
  
        return categoryData.reduce(
          (
            highest,
            current
          ) => {
            return current.amount >
              highest.amount
              ? current
              : highest;
          }
        );
      }, [categoryData]);
  
    // ====================================================
    // SPENDING SCORE
    // ====================================================
  
    const spendingScore =
      useMemo(() => {
        if (
          monthlyIncome <= 0
        ) {
          return 0;
        }
  
        const spendingRatio =
          totalExpenses /
          monthlyIncome;
  
        if (
          spendingRatio <=
          0.3
        ) {
          return 100;
        }
  
        if (
          spendingRatio <=
          0.5
        ) {
          return 90;
        }
  
        if (
          spendingRatio <=
          0.7
        ) {
          return 75;
        }
  
        if (
          spendingRatio <=
          0.85
        ) {
          return 60;
        }
  
        if (
          spendingRatio <= 1
        ) {
          return 40;
        }
  
        return 20;
      }, [
        monthlyIncome,
        totalExpenses,
      ]);
  
    // ====================================================
    // MONTHLY EXPENSE CHART
    // ====================================================
  
    const monthlyChartData =
      useMemo(() => {
        const monthlyTotals =
          {};
  
        expenses.forEach(
          (expense) => {
            if (!expense.date) {
              return;
            }
  
            const date =
              new Date(
                expense.date
              );
  
            if (
              Number.isNaN(
                date.getTime()
              )
            ) {
              return;
            }
  
            const month =
              date.toLocaleString(
                "en-US",
                {
                  month: "short",
                }
              );
  
            if (
              !monthlyTotals[
                month
              ]
            ) {
              monthlyTotals[
                month
              ] = 0;
            }
  
            monthlyTotals[
              month
            ] += Number(
              expense.amount || 0
            );
          }
        );
  
        return Object.entries(
          monthlyTotals
        ).map(
          ([
            month,
            amount,
          ]) => ({
            month,
            amount,
          })
        );
      }, [expenses]);
  
    // ====================================================
    // CHALLENGES
    // ====================================================
  
    const completeChallenge = (
      challengeId
    ) => {
      if (!challengeId) {
        return;
      }
  
      if (
        completedChallenges.includes(
          challengeId
        )
      ) {
        return;
      }
  
      setCompletedChallenges(
        (previousChallenges) => [
          ...previousChallenges,
          challengeId,
        ]
      );
  
      // Reward
      setCoins(
        (previousCoins) =>
          previousCoins + 25
      );
  
      // Daily activity
      recordDailyActivity();
  
      // Activity log
      addActivityLog({
        user,
  
        type: "achievement",
  
        title:
          "Daily Challenge Completed",
  
        message:
          `${user?.name || "Student"} completed challenge #${challengeId} and earned 25 coins.`,
  
        extra: {
          challengeId,
          rewardCoins: 25,
        },
      });
    };
  
    // ====================================================
    // MANUAL STREAK UPDATE
    // ====================================================
  
    const updateStreak = (
      value
    ) => {
      const numericValue =
        Number(value);
  
      if (
        Number.isNaN(
          numericValue
        ) ||
        numericValue < 0
      ) {
        return;
      }
  
      setStreak(
        numericValue
      );
  
      addActivityLog({
        user,
  
        type: "achievement",
  
        title:
          "Streak Updated",
  
        message:
          `${user?.name || "Student"} updated their streak to ${numericValue} days.`,
  
        extra: {
          streak:
            numericValue,
        },
      });
    };
  
    // ====================================================
    // RESET CURRENT USER DATA
    // ====================================================
  
    const resetUserData = () => {
      if (!user?.id) {
        return;
      }
  
      const storageKey =
        getUserStorageKey(user.id);
  
      const defaultData =
        getDefaultUserData();
  
      try {
        localStorage.setItem(
          storageKey,
          JSON.stringify(
            defaultData
          )
        );
  
        setMonthlyIncome(0);
  
        setExpenses([]);
  
        setBudget(0);
  
        setSavingsGoal(0);
  
        setCoins(0);
  
        setCompletedChallenges(
          []
        );
  
        setStreak(0);
  
        setBadges([]);
  
        setLastActivityDate(
          null
        );
  
        addActivityLog({
          user,
  
          type: "other",
  
          title:
            "Financial Data Reset",
  
          message:
            `${user?.name || "Student"} reset their SpendWise financial data.`,
  
          extra: {
            reset: true,
          },
        });
  
        window.dispatchEvent(
          new CustomEvent(
            "spendwise-data-updated",
            {
              detail: {
                userId: user.id,
              },
            }
          )
        );
      } catch (error) {
        console.error(
          "Failed to reset user data:",
          error
        );
      }
    };
  
    // ====================================================
    // CONTEXT VALUE
    // ====================================================
  
    const value = {
      // User
      user,
  
      loadingData,
  
      // Income
      monthlyIncome,
  
      updateMonthlyIncome,
  
      setMonthlyIncome,
  
      // Expenses
      expenses,
  
      addExpense,
  
      deleteExpense,
  
      clearExpenses,
  
      // Budget
      budget,
  
      updateBudget,
  
      setBudget,
  
      // Savings
      savingsGoal,
  
      updateSavingsGoal,
  
      setSavingsGoal,
  
      // Calculated
      totalExpenses,
  
      currentSavings,
  
      remainingBudget,
  
      budgetPercentage,
  
      savingsPercentage,
  
      expenseCount,
  
      averageExpense,
  
      // Categories
      categoryData,
  
      highestSpendingCategory,
  
      // Score
      spendingScore,
  
      // Charts
      monthlyChartData,
  
      // ====================================================
      // GAMIFICATION
      // ====================================================
  
      coins,
  
      addCoins,
  
      completedChallenges,
  
      completeChallenge,
  
      streak,
  
      updateStreak,
  
      badges,
  
      addBadge,
  
      lastActivityDate,
  
      recordDailyActivity,
  
      checkBadges,
  
      // Reset
      resetUserData,
    };
  
    return (
      <ExpenseContext.Provider
        value={value}
      >
        {children}
      </ExpenseContext.Provider>
    );
  };
  
  // ======================================================
  // CUSTOM HOOK
  // ======================================================
  
  export const useExpenses = () => {
    const context =
      useContext(
        ExpenseContext
      );
  
    if (!context) {
      throw new Error(
        "useExpenses must be used inside an ExpenseProvider."
      );
    }
  
    return context;
  };