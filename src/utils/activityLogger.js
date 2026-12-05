
const API_URL = "/api";

// ==========================================
// ADD ACTIVITY LOG TO MONGODB
// ==========================================

export const addActivityLog = async ({
  type,
  title,
  message = "",
  user = null,
  extra = {},
}) => {
  try {
    const token = localStorage.getItem("spendwise_token");

    if (!token) {
      console.warn("Activity log not saved: Student is not logged in.");
      return null;
    }

    const response = await fetch(`${API_URL}/activity-logs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        type,
        title,
        message,
        extra,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Failed to save activity log");
    }

    const savedActivity = data.activity;

    window.dispatchEvent(
      new CustomEvent("spendwise-activity-updated", {
        detail: {
          userId: savedActivity.studentId,
          activity: savedActivity,
        },
      })
    );

    return savedActivity;
  } catch (error) {
    console.error("Failed to save activity log:", error.message);
    return null;
  }
};

// ==========================================
// GET ACTIVITY LOGS
// Admin activity logs are fetched from the
// admin API in the ActivityLogs page.
// ==========================================

export const getActivityLogs = async () => {
  try {
    const token = sessionStorage.getItem("spendwise_admin_token");

    if (!token) {
      console.warn("Admin token not found.");
      return [];
    }

    const response = await fetch(`${API_URL}/admin/activity-logs`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Failed to fetch activity logs");
    }

    return data.activities || [];
  } catch (error) {
    console.error("Failed to fetch activity logs:", error.message);
    return [];
  }
};

// ==========================================
// CLEAR ACTIVITY LOGS
// Admin-only operation
// ==========================================

export const clearActivityLogs = async () => {
  try {
    const token = sessionStorage.getItem("spendwise_admin_token");

    if (!token) {
      throw new Error("Admin authentication required");
    }

    const response = await fetch(`${API_URL}/admin/activity-logs`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Failed to clear activity logs");
    }

    window.dispatchEvent(
      new CustomEvent("spendwise-activity-updated")
    );

    return data;
  } catch (error) {
    console.error("Failed to clear activity logs:", error.message);
    throw error;
  }
};
