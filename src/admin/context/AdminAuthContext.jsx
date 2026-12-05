
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

const AdminAuthContext = createContext(null);

// ==========================================
// ADMIN SESSION STORAGE
// ==========================================

const ADMIN_TOKEN_KEY = "spendwise_admin_token";
const ADMIN_SESSION_KEY = "spendwise_admin_current_user";

const API_URL = "/api";

// ==========================================
// ADMIN AUTH PROVIDER
// ==========================================

export const AdminAuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  // ==========================================
  // CLEAR ADMIN SESSION
  // ==========================================

  const clearAdminSession = () => {
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    setAdmin(null);
  };

  // ==========================================
  // RESTORE ADMIN SESSION
  // ==========================================

  useEffect(() => {
    let isMounted = true;

    const restoreAdminSession = async () => {
      const token = sessionStorage.getItem(ADMIN_TOKEN_KEY);

      if (!token) {
        if (isMounted) {
          setLoading(false);
        }
        return;
      }

      try {
        const response = await fetch(`${API_URL}/admin/profile`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok || !data.success || !data.admin) {
          if (isMounted) {
            clearAdminSession();
          }
          return;
        }

        const adminId = data.admin.id || data.admin._id;

        if (!adminId) {
          if (isMounted) {
            clearAdminSession();
          }
          return;
        }

        const verifiedAdmin = {
          id: String(adminId),
          name: data.admin.name,
          email: data.admin.email,
          role: "admin",
        };

        if (isMounted) {
          sessionStorage.setItem(
            ADMIN_SESSION_KEY,
            JSON.stringify(verifiedAdmin)
          );

          setAdmin(verifiedAdmin);
        }
      } catch (error) {
        console.error("Admin session restoration failed:", error);

        // Keep the token if the server is temporarily unavailable.
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    restoreAdminSession();

    return () => {
      isMounted = false;
    };
  }, []);

  // ==========================================
  // ADMIN LOGIN
  // ==========================================

  const loginAdmin = async (email, password) => {
    const cleanEmail =
      typeof email === "string"
        ? email.trim().toLowerCase()
        : "";

    if (!cleanEmail || !password) {
      return {
        success: false,
        message: "Please enter email and password.",
      };
    }

    try {
      const response = await fetch(`${API_URL}/admin/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: cleanEmail,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        return {
          success: false,
          message: data.message || "Invalid admin email or password.",
        };
      }

      const adminId = data.admin?.id || data.admin?._id;

      if (!data.token || !adminId) {
        return {
          success: false,
          message: "Invalid server response.",
        };
      }

      const loggedInAdmin = {
        id: String(adminId),
        name: data.admin.name,
        email: data.admin.email,
        role: "admin",
      };

      sessionStorage.setItem(ADMIN_TOKEN_KEY, data.token);

      sessionStorage.setItem(
        ADMIN_SESSION_KEY,
        JSON.stringify(loggedInAdmin)
      );

      setAdmin(loggedInAdmin);
      setLoading(false);

      return {
        success: true,
        message: data.message || "Admin login successful.",
        admin: loggedInAdmin,
      };
    } catch (error) {
      console.error("Admin Login Error:", error);

      return {
        success: false,
        message: "Unable to connect to server. Please try again.",
      };
    }
  };

  // ==========================================
  // CHANGE ADMIN PASSWORD
  // ==========================================

  const changeAdminPassword = async (
    currentPassword,
    newPassword
  ) => {
    if (!currentPassword || !newPassword) {
      return {
        success: false,
        message: "Please enter both passwords.",
      };
    }

    if (newPassword.length < 8) {
      return {
        success: false,
        message: "New password must contain at least 8 characters.",
      };
    }

    if (currentPassword === newPassword) {
      return {
        success: false,
        message:
          "New password must be different from the current password.",
      };
    }

    const token = sessionStorage.getItem(ADMIN_TOKEN_KEY);

    if (!token) {
      return {
        success: false,
        message: "Admin session expired. Please log in again.",
      };
    }

    try {
      const response = await fetch(
        `${API_URL}/admin/change-password`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            currentPassword,
            newPassword,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        return {
          success: false,
          message: data.message || "Password change failed.",
        };
      }

      return {
        success: true,
        message:
          data.message || "Admin password changed successfully.",
      };
    } catch (error) {
      console.error("Admin Password Change Error:", error);

      return {
        success: false,
        message: "Unable to connect to server. Please try again.",
      };
    }
  };

  // ==========================================
  // ADMIN LOGOUT
  // ==========================================

  const logoutAdmin = () => {
    clearAdminSession();
  };

  // ==========================================
  // AUTH STATUS
  // ==========================================

  const isAdminAuthenticated = Boolean(admin);

  const value = {
    admin,
    loading,
    loginAdmin,
    logoutAdmin,
    changeAdminPassword,
    isAdminAuthenticated,
  };

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
};

// ==========================================
// CUSTOM ADMIN AUTH HOOK
// ==========================================

export const useAdminAuth = () => {
  const context = useContext(AdminAuthContext);

  if (!context) {
    throw new Error(
      "useAdminAuth must be used inside AdminAuthProvider."
    );
  }

  return context;
};

export default AdminAuthContext;
