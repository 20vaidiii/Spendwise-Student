const ACTIVITY_LOG_KEY = "spendwise_activity_logs";

export const addActivityLog = ({
  type,
  title,
  message,
  user = null,
  extra = {},
}) => {
  try {
    const newLog = {
      id:
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random()}`,

      type,
      title,
      message,

      studentId: user?.id || null,
      studentName: user?.name || "Unknown User",
      email: user?.email || "",

      timestamp: new Date().toISOString(),

      ...extra,
    };

    const existingLogs = JSON.parse(
      localStorage.getItem(ACTIVITY_LOG_KEY) || "[]"
    );

    const updatedLogs = [newLog, ...existingLogs].slice(0, 1000);

    localStorage.setItem(
      ACTIVITY_LOG_KEY,
      JSON.stringify(updatedLogs)
    );

    window.dispatchEvent(
      new CustomEvent("spendwise-activity-updated", {
        detail: {
          userId: user?.id || null,
          activity: newLog,
        },
      })
    );

    return newLog;
  } catch (error) {
    console.error("Failed to save activity log:", error);
    return null;
  }
};

export const getActivityLogs = () => {
  try {
    return JSON.parse(
      localStorage.getItem(ACTIVITY_LOG_KEY) || "[]"
    );
  } catch (error) {
    console.error("Failed to read activity logs:", error);
    return [];
  }
};

export const clearActivityLogs = () => {
  localStorage.removeItem(ACTIVITY_LOG_KEY);

  window.dispatchEvent(
    new CustomEvent("spendwise-activity-updated")
  );
};