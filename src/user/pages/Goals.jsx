
import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  FaBullseye,
  FaPlus,
  FaTrash,
  FaCheckCircle,
  FaCalendarAlt,
  FaWallet,
  FaPiggyBank,
  FaTrophy,
  FaLightbulb,
  FaArrowUp,
} from "react-icons/fa";

import { useAuth } from "../../context/AuthContext";
import { useExpenses } from "../../context/ExpenseContext";
import { addActivityLog } from "../../utils/activityLogger";

const Goals = () => {
  const goalFormRef = useRef(null);
  const { user } = useAuth();

  const {
    monthlyIncome,
    currentSavings,
    refreshCoins,
  } = useExpenses();

  // ==========================================
  // STATES
  // ==========================================

  const [goals, setGoals] = useState([]);

  const [showForm, setShowForm] = useState(false);
  useEffect(() => {
    if (showForm) {
      const timer = setTimeout(() => {
        goalFormRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 400);
  
      return () => clearTimeout(timer);
    }
  }, [showForm]);

  const [goalName, setGoalName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [savedAmount, setSavedAmount] = useState("");
  const [targetDate, setTargetDate] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [deletingGoalId, setDeletingGoalId] = useState(null);
  const [completingGoalId, setCompletingGoalId] = useState(null);

  const [error, setError] = useState("");

  // ==========================================
  // GOAL ID HELPER
  // ==========================================

  const getGoalId = (goal) =>
    String(goal?._id || goal?.id || "");

  // ==========================================
  // AUTHENTICATED API REQUEST
  // ==========================================

  const goalsRequest = async (url, options = {}) => {
    const token = localStorage.getItem("spendwise_token");

    if (!token) {
      throw new Error("Please login again.");
    }

    const response = await fetch(`/api${url}`, {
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

  // ==========================================
  // DISPATCH GOAL UPDATE EVENT
  // ==========================================

  const notifyGoalsUpdated = () => {
    window.dispatchEvent(
      new CustomEvent("spendwise-goals-updated")
    );
  };

  // ==========================================
  // LOAD GOALS FROM MONGODB
  // ==========================================

  const loadGoals = async () => {
    if (!user?.id) {
      setGoals([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const data = await goalsRequest("/goals");

      const serverGoals = Array.isArray(data.goals)
        ? data.goals
        : [];

      setGoals(serverGoals);
    } catch (error) {
      console.error("Failed to load goals:", error);
      setError(error.message || "Unable to load goals.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const fetchGoals = async () => {
      if (!user?.id) {
        setGoals([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError("");

      try {
        const data = await goalsRequest("/goals");

        if (cancelled) return;

        setGoals(
          Array.isArray(data.goals) ? data.goals : []
        );
      } catch (error) {
        if (!cancelled) {
          console.error("Failed to load goals:", error);
          setError(error.message || "Unable to load goals.");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    fetchGoals();

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // ==========================================
  // ADD GOAL - MONGODB
  // ==========================================

  const addGoal = async (event) => {
    event.preventDefault();

    const cleanName = goalName.trim();
    const target = Number(targetAmount);
    const saved = Number(savedAmount || 0);

    if (
      !cleanName ||
      !Number.isFinite(target) ||
      target <= 0 ||
      !Number.isFinite(saved) ||
      saved < 0 ||
      saved > target ||
      !targetDate
    ) {
      setError(
        "Please enter valid goal details. Saved amount cannot exceed the target."
      );
      return;
    }

    if (!user?.id) {
      setError("Please login again.");
      return;
    }

    setIsSaving(true);
    setError("");

    try {
      const data = await goalsRequest("/goals", {
        method: "POST",
        body: JSON.stringify({
          name: cleanName,
          targetAmount: target,
          savedAmount: saved,
          targetDate,
        }),
      });

      const savedGoal = data.goal || data.savedGoal;

      if (!savedGoal) {
        throw new Error(
          "Server did not return the saved goal."
        );
      }

      setGoals((previous) => [
        savedGoal,
        ...previous,
      ]);

      notifyGoalsUpdated();

      // Activity logging should not undo a successful goal save.
      try {
        await addActivityLog({
          type: "goal",
          title: "Goal Created",
          message: `Student created a new goal: ${cleanName}`,
          user,
          extra: {
            action: "create",
            goalName: cleanName,
            targetAmount: target,
          },
        });
      } catch (activityError) {
        console.error(
          "Goal activity logging failed:",
          activityError
        );
      }

      setGoalName("");
      setTargetAmount("");
      setSavedAmount("");
      setTargetDate("");
      setShowForm(false);
    } catch (error) {
      console.error("Failed to create goal:", error);
      setError(error.message || "Unable to create goal.");
    } finally {
      setIsSaving(false);
    }
  };

  // ==========================================
  // DELETE GOAL - MONGODB
  // ==========================================

  const deleteGoal = async (id) => {
    const goalToDelete = goals.find(
      (goal) => getGoalId(goal) === String(id)
    );

    if (!goalToDelete || deletingGoalId) return;

    setDeletingGoalId(String(id));
    setError("");

    try {
      await goalsRequest(`/goals/${id}`, {
        method: "DELETE",
      });

      setGoals((previous) =>
        previous.filter(
          (goal) => getGoalId(goal) !== String(id)
        )
      );

      notifyGoalsUpdated();

      try {
        await addActivityLog({
          type: "goal",
          title: "Goal Deleted",
          message: `Student deleted the goal: ${goalToDelete.name}`,
          user,
          extra: {
            action: "delete",
            goalName: goalToDelete.name,
            targetAmount: goalToDelete.targetAmount,
          },
        });
      } catch (activityError) {
        console.error(
          "Goal deletion activity logging failed:",
          activityError
        );
      }
    } catch (error) {
      console.error("Failed to delete goal:", error);
      setError(error.message || "Unable to delete goal.");
    } finally {
      setDeletingGoalId(null);
    }
  };

  // ==========================================
  // COMPLETE GOAL - MONGODB
  // AWARD 50 COINS ONLY ONCE
  // ==========================================

  const completeGoal = async (id) => {
    const goalToComplete = goals.find(
      (goal) => getGoalId(goal) === String(id)
    );

    if (!goalToComplete || completingGoalId) return;

    if (
      goalToComplete.completed ||
      Number(goalToComplete.savedAmount) >=
        Number(goalToComplete.targetAmount)
    ) {
      return;
    }

    setCompletingGoalId(String(id));
    setError("");

    try {
      const data = await goalsRequest(
        `/goals/${id}/complete`,
        {
          method: "PUT",
        }
      );

      const updatedGoal = data.goal || data.updatedGoal;

      if (!updatedGoal) {
        throw new Error(
          "Server did not return the completed goal."
        );
      }

      setGoals((previous) =>
        previous.map((goal) =>
          getGoalId(goal) === String(id)
            ? updatedGoal
            : goal
        )
      );

      notifyGoalsUpdated();

      // Backend already awarded coins.
      // Only refresh the frontend balance.
      const coinResult = await refreshCoins();

      if (!coinResult?.success) {
        console.error(
          "Goal completed, but coin balance refresh failed:",
          coinResult?.message
        );
      }

      const coinsEarned = Number(data.coinsEarned) || 0;

      // Log the reward only when the backend confirms
      // that coins were actually awarded.
      if (coinsEarned > 0) {
        try {
          await addActivityLog({
            type: "goal",
            title: "Goal Completed",
            message: `Student completed the goal: ${goalToComplete.name}`,
            user,
            extra: {
              action: "complete",
              goalName: goalToComplete.name,
              targetAmount: goalToComplete.targetAmount,
              coinsEarned,
            },
          });
        } catch (activityError) {
          console.error(
            "Goal completion activity logging failed:",
            activityError
          );
        }
      }
    } catch (error) {
      console.error("Failed to complete goal:", error);
      setError(error.message || "Unable to complete goal.");
    } finally {
      setCompletingGoalId(null);
    }
  };

  // ==========================================
  // TOTAL TARGET
  // ==========================================

  const totalTarget = useMemo(() => {
    return goals.reduce(
      (total, goal) =>
        total + Number(goal.targetAmount || 0),
      0
    );
  }, [goals]);

  // ==========================================
  // TOTAL SAVED
  // ==========================================

  const totalSaved = useMemo(() => {
    return goals.reduce(
      (total, goal) =>
        total + Number(goal.savedAmount || 0),
      0
    );
  }, [goals]);

  const completedGoals = goals.filter(
    (goal) =>
      goal.completed ||
      Number(goal.savedAmount) >=
        Number(goal.targetAmount)
  ).length;

  const overallProgress =
    totalTarget > 0
      ? Math.min(
          (totalSaved / totalTarget) * 100,
          100
        )
      : 0;

  // ==========================================
  // QUICK SUGGESTIONS
  // ==========================================

  const quickSuggestions = [
    {
      title: "Small Goal",
      amount: Math.round(
        Number(monthlyIncome || 0) * 0.1
      ),
      text: "Good for short-term needs",
    },
    {
      title: "Balanced Goal",
      amount: Math.round(
        Number(monthlyIncome || 0) * 0.2
      ),
      text: "A comfortable monthly target",
    },
    {
      title: "Big Goal",
      amount: Math.round(
        Number(monthlyIncome || 0) * 0.3
      ),
      text: "For an important purchase",
    },
  ];

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="mx-auto max-w-7xl space-y-6 py-6">

      {/* HERO */}

      <motion.section
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#EF99B4] via-[#FCE2DA] to-[#E0FFFA] p-6 shadow-xl sm:p-8"
      >
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/30 blur-2xl" />

        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/70 px-4 py-2 text-xs font-bold text-[#374151]">
              <FaBullseye className="text-[#EF99B4]" />
              Financial Goals
            </div>

            <h1 className="text-3xl font-black tracking-tight text-[#374151] sm:text-4xl">
              Turn your dreams into goals. ✨
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-[#6B7280] sm:text-base">
              Create savings goals, track your progress,
              and stay motivated until you reach every
              target.
            </p>
          </div>

          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => setShowForm(!showForm)}
            className="flex items-center justify-center gap-2 rounded-2xl bg-[#374151] px-5 py-3 text-sm font-bold text-white shadow-lg"
          >
            <FaPlus />
            Create Goal
          </motion.button>
        </div>
      </motion.section>

      {/* SUMMARY */}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">

        <SummaryCard
          title="Active Goals"
          value={goals.length - completedGoals}
          icon={<FaBullseye />}
          iconClass="bg-[#FCE2DA] text-[#EF99B4]"
        />

        <SummaryCard
          title="Total Target"
          value={`₹${totalTarget.toLocaleString("en-IN")}`}
          icon={<FaWallet />}
          iconClass="bg-[#C6EBFD] text-[#7AACEB]"
        />

        <SummaryCard
          title="Saved Toward Goals"
          value={`₹${totalSaved.toLocaleString("en-IN")}`}
          icon={<FaPiggyBank />}
          iconClass="bg-[#E0FFFA] text-[#6FCF97]"
        />

        <SummaryCard
          title="Completed"
          value={completedGoals}
          icon={<FaTrophy />}
          iconClass="bg-[#FCE2DA] text-[#F2C94C]"
        />

      </section>

      {/* OVERALL PROGRESS */}

      <motion.section
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        className="rounded-3xl border border-white/70 bg-white/75 p-6 shadow-lg backdrop-blur-xl"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold text-[#374151]">
              Overall Goal Progress
            </p>

            <p className="mt-1 text-xs text-[#9CA3AF]">
              Keep going — every small saving counts.
            </p>
          </div>

          <p className="text-2xl font-black text-[#7AACEB]">
            {Math.round(overallProgress)}%
          </p>
        </div>

        <div className="mt-5 h-4 overflow-hidden rounded-full bg-[#F1F5F9]">
          <motion.div
            initial={{ width: 0 }}
            animate={{
              width: `${overallProgress}%`,
            }}
            transition={{ duration: 1 }}
            className="h-full rounded-full bg-gradient-to-r from-[#7AACEB] via-[#C6EBFD] to-[#EF99B4]"
          />
        </div>
      </motion.section>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-medium text-red-600">
            {error}
          </p>

          <button
            onClick={loadGoals}
            disabled={isLoading}
            className="rounded-xl bg-red-100 px-4 py-2 text-xs font-bold text-red-700 disabled:opacity-50"
          >
            Retry
          </button>
        </div>
      )}

      {/* ADD GOAL FORM */}

      {showForm && (
        <motion.section
        ref={goalFormRef}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-white/70 bg-white/80 p-6 shadow-xl backdrop-blur-xl"
        >
          <div className="mb-5">
            <h2 className="text-xl font-black text-[#374151]">
              Create a New Goal 🎯
            </h2>

            <p className="mt-1 text-sm text-[#9CA3AF]">
              Give your money a purpose and start tracking
              it.
            </p>
          </div>

          <form
            onSubmit={addGoal}
            className="grid grid-cols-1 gap-4 md:grid-cols-2"
          >
            <InputField
              label="Goal Name"
              type="text"
              value={goalName}
              onChange={setGoalName}
              placeholder="e.g. New Laptop"
            />

            <InputField
              label="Target Amount"
              type="number"
              value={targetAmount}
              onChange={setTargetAmount}
              placeholder="e.g. 50000"
            />

            <InputField
              label="Already Saved"
              type="number"
              value={savedAmount}
              onChange={setSavedAmount}
              placeholder="e.g. 5000"
            />

            <InputField
              label="Target Date"
              type="date"
              value={targetDate}
              onChange={setTargetDate}
            />

            <div className="flex flex-col gap-3 pt-2 sm:flex-row md:col-span-2">
              <button
                type="submit"
                disabled={isSaving}
                className="flex items-center justify-center gap-2 rounded-2xl bg-[#7AACEB] px-5 py-3 text-sm font-bold text-white shadow-md hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <FaPlus />
                {isSaving ? "Saving..." : "Add Goal"}
              </button>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                disabled={isSaving}
                className="rounded-2xl border border-[#E5E7EB] bg-white px-5 py-3 text-sm font-bold text-[#6B7280] disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </motion.section>
      )}

      {/* GOALS */}

      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-black text-[#374151]">
              Your Goals
            </h2>

            <p className="mt-1 text-sm text-[#9CA3AF]">
              Track every goal and watch your progress grow.
            </p>
          </div>

          <button
            onClick={loadGoals}
            disabled={isLoading}
            className="rounded-xl border border-[#C6EBFD] bg-white px-3 py-2 text-xs font-bold text-[#7AACEB] disabled:opacity-50"
          >
            {isLoading ? "Loading..." : "Refresh"}
          </button>
        </div>

        {isLoading ? (
          <div className="rounded-3xl bg-white/75 p-10 text-center shadow-lg">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#C6EBFD] border-t-[#7AACEB]" />

            <p className="mt-4 text-sm font-semibold text-[#9CA3AF]">
              Loading your goals...
            </p>
          </div>
        ) : goals.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl border border-dashed border-[#C6EBFD] bg-white/70 p-10 text-center shadow-lg"
          >
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FCE2DA] text-2xl text-[#EF99B4]">
              <FaBullseye />
            </div>

            <h3 className="mt-5 text-xl font-black text-[#374151]">
              No goals yet
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#9CA3AF]">
              Create your first financial goal and start
              turning your plans into reality.
            </p>

            <button
              onClick={() => setShowForm(true)}
              className="mt-5 rounded-2xl bg-[#7AACEB] px-5 py-3 text-sm font-bold text-white shadow-md"
            >
              Create Your First Goal
            </button>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {goals.map((goal, index) => {
              const goalId = getGoalId(goal);

              const progress =
                Number(goal.targetAmount) > 0
                  ? Math.min(
                      (Number(goal.savedAmount) /
                        Number(goal.targetAmount)) *
                        100,
                      100
                    )
                  : 0;

              const completed =
                Boolean(goal.completed) || progress >= 100;

              const remaining = Math.max(
                Number(goal.targetAmount) -
                  Number(goal.savedAmount),
                0
              );

              return (
                <motion.div
                  key={goalId}
                  initial={{
                    opacity: 0,
                    y: 20,
                  }}
                  animate={{
                    opacity: 1,
                    y: 0,
                  }}
                  transition={{
                    delay: index * 0.05,
                  }}
                  whileHover={{ y: -4 }}
                  className="rounded-3xl border border-white/70 bg-white/80 p-6 shadow-lg backdrop-blur-xl"
                >
                  <div className="flex items-start justify-between gap-4">

                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
                          completed
                            ? "bg-[#E0FFFA] text-[#6FCF97]"
                            : "bg-[#FCE2DA] text-[#EF99B4]"
                        }`}
                      >
                        {completed ? (
                          <FaCheckCircle />
                        ) : (
                          <FaBullseye />
                        )}
                      </div>

                      <div>
                        <h3 className="font-black text-[#374151]">
                          {goal.name}
                        </h3>

                        <div className="mt-1 flex items-center gap-1 text-xs text-[#9CA3AF]">
                          <FaCalendarAlt />

                          {new Date(
                            `${goal.targetDate}T00:00:00`
                          ).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => deleteGoal(goalId)}
                      disabled={
                        deletingGoalId === goalId ||
                        completingGoalId === goalId
                      }
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF1F2] text-[#EB5757] hover:bg-[#FFE4E6] disabled:cursor-not-allowed disabled:opacity-50"
                      aria-label={`Delete ${goal.name}`}
                    >
                      {deletingGoalId === goalId ? (
                        <span className="text-xs">...</span>
                      ) : (
                        <FaTrash className="text-xs" />
                      )}
                    </button>

                  </div>

                  <div className="mt-6 flex items-end justify-between">

                    <div>
                      <p className="text-xs font-semibold text-[#9CA3AF]">
                        Saved
                      </p>

                      <p className="mt-1 text-2xl font-black text-[#374151]">
                        ₹
                        {Number(
                          goal.savedAmount
                        ).toLocaleString("en-IN")}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-xs font-semibold text-[#9CA3AF]">
                        Target
                      </p>

                      <p className="mt-1 text-lg font-black text-[#7AACEB]">
                        ₹
                        {Number(
                          goal.targetAmount
                        ).toLocaleString("en-IN")}
                      </p>
                    </div>

                  </div>

                  <div className="mt-5">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-bold text-[#6B7280]">
                        Progress
                      </span>

                      <span className="text-xs font-black text-[#374151]">
                        {Math.round(progress)}%
                      </span>
                    </div>

                    <div className="h-3 overflow-hidden rounded-full bg-[#F1F5F9]">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{
                          width: `${progress}%`,
                        }}
                        transition={{
                          duration: 0.8,
                        }}
                        className="h-full rounded-full bg-gradient-to-r from-[#7AACEB] to-[#EF99B4]"
                      />
                    </div>
                  </div>

                  <div className="mt-4 rounded-2xl bg-[#F8FAFC] p-4">
                    {completed ? (
                      <div className="flex items-center gap-2 text-sm font-bold text-[#6FCF97]">
                        <FaTrophy />
                        Goal completed! Amazing work 🎉
                      </div>
                    ) : (
                      <p className="text-xs leading-5 text-[#6B7280]">
                        ₹
                        {remaining.toLocaleString(
                          "en-IN"
                        )}{" "}
                        more to reach this goal.
                      </p>
                    )}
                  </div>

                  {!completed && (
                    <button
                      onClick={() => completeGoal(goalId)}
                      disabled={
                        completingGoalId === goalId ||
                        deletingGoalId === goalId
                      }
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-[#C6EBFD] bg-[#E0FFFA] px-4 py-3 text-xs font-bold text-[#374151] hover:bg-[#C6EBFD] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <FaCheckCircle />
                      {completingGoalId === goalId
                        ? "Completing..."
                        : "Mark as Completed"}
                    </button>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      {/* QUICK SUGGESTIONS */}

      <section>
        <div className="mb-4">
          <h2 className="text-xl font-black text-[#374151]">
            Goal Ideas 💡
          </h2>

          <p className="mt-1 text-sm text-[#9CA3AF]">
            Suggested amounts based on your monthly
            income.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {quickSuggestions.map((suggestion) => (
            <motion.button
              key={suggestion.title}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                setTargetAmount(
                  suggestion.amount || ""
                );
                setShowForm(true);
              }}
              className="rounded-3xl border border-white/70 bg-white/75 p-5 text-left shadow-lg backdrop-blur-xl"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FCE2DA] text-[#EF99B4]">
                  <FaLightbulb />
                </div>

                <FaArrowUp className="text-[#7AACEB]" />
              </div>

              <h3 className="mt-4 font-black text-[#374151]">
                {suggestion.title}
              </h3>

              <p className="mt-1 text-xl font-black text-[#7AACEB]">
                ₹
                {suggestion.amount.toLocaleString(
                  "en-IN"
                )}
              </p>

              <p className="mt-1 text-xs text-[#9CA3AF]">
                {suggestion.text}
              </p>
            </motion.button>
          ))}
        </div>
      </section>

      {/* SMART TIP */}

      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-white/70 bg-gradient-to-r from-[#E0FFFA] to-[#C6EBFD] p-6 shadow-lg"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/80 text-xl text-[#7AACEB] shadow-sm">
            <FaLightbulb />
          </div>

          <div>
            <h3 className="font-black text-[#374151]">
              Smart Goal Tip
            </h3>

            <p className="mt-1 text-sm leading-6 text-[#6B7280]">
              Try setting realistic deadlines and save a
              small amount consistently instead of waiting
              for a large amount to appear. Your current
              savings are ₹
              {Number(
                currentSavings || 0
              ).toLocaleString("en-IN")}.
            </p>
          </div>
        </div>
      </motion.section>

    </div>
  );
};

/* ================================
   SUMMARY CARD
================================ */

const SummaryCard = ({
  title,
  value,
  icon,
  iconClass,
}) => {
  return (
    <motion.div
      whileHover={{ y: -3 }}
      className="rounded-3xl border border-white/70 bg-white/75 p-5 shadow-lg backdrop-blur-xl"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-[#9CA3AF]">
            {title}
          </p>

          <h2 className="mt-2 text-2xl font-black text-[#374151]">
            {value}
          </h2>
        </div>

        <div
          className={`flex h-12 w-12 items-center justify-center rounded-2xl ${iconClass}`}
        >
          {icon}
        </div>
      </div>
    </motion.div>
  );
};

/* ================================
   INPUT FIELD
================================ */

const InputField = ({
  label,
  type,
  value,
  onChange,
  placeholder,
}) => {
  return (
    <div>
      <label className="mb-2 block text-xs font-bold text-[#6B7280]">
        {label}
      </label>

      <input
        type={type}
        min={type === "number" ? "0" : undefined}
        value={value}
        onChange={(event) =>
          onChange(event.target.value)
        }
        placeholder={placeholder}
        className="w-full rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm outline-none focus:border-[#7AACEB] focus:ring-2 focus:ring-[#C6EBFD]"
      />
    </div>
  );
};

export default Goals;

