import React, {
    createContext,
    useContext,
    useEffect,
    useState,
  } from "react";
  
  const AdminAuthContext = createContext(null);
  
  const ADMIN_SESSION_KEY = "spendwise_admin_current_user";
  const ADMIN_PASSWORD_KEY = "spendwise_admin_password";
  
  const DEFAULT_ADMIN = {
    id: "admin_001",
    name: "SpendWise Admin",
    email: "admin@spendwise.com",
    role: "admin",
  };
  
  const DEFAULT_PASSWORD = "admin123";
  
  export const AdminAuthProvider = ({ children }) => {
    const [admin, setAdmin] = useState(null);
    const [loading, setLoading] = useState(true);
  
    /* ===============================
        RESTORE ADMIN SESSION
    =============================== */
  
    useEffect(() => {
      try {
        const savedAdmin = localStorage.getItem(ADMIN_SESSION_KEY);
  
        if (savedAdmin) {
          const parsedAdmin = JSON.parse(savedAdmin);
  
          if (parsedAdmin?.id && parsedAdmin?.email) {
            setAdmin(parsedAdmin);
          } else {
            localStorage.removeItem(ADMIN_SESSION_KEY);
          }
        }
      } catch (error) {
        console.error("Failed to restore admin session:", error);
        localStorage.removeItem(ADMIN_SESSION_KEY);
      } finally {
        setLoading(false);
      }
    }, []);
  
    /* ===============================
        ADMIN LOGIN
    =============================== */
  
    const loginAdmin = (email, password) => {
      const cleanEmail = email?.trim().toLowerCase();
  
      if (!cleanEmail || !password) {
        return {
          success: false,
          message: "Please enter email and password.",
        };
      }
  
      const savedPassword =
        localStorage.getItem(ADMIN_PASSWORD_KEY) ||
        DEFAULT_PASSWORD;
  
      if (
        cleanEmail !== DEFAULT_ADMIN.email ||
        password !== savedPassword
      ) {
        return {
          success: false,
          message: "Invalid admin email or password.",
        };
      }
  
      const loggedInAdmin = {
        ...DEFAULT_ADMIN,
        email: cleanEmail,
      };
  
      localStorage.setItem(
        ADMIN_SESSION_KEY,
        JSON.stringify(loggedInAdmin)
      );
  
      setAdmin(loggedInAdmin);
  
      return {
        success: true,
        message: "Admin login successful.",
        admin: loggedInAdmin,
      };
    };
  
    /* ===============================
        CHANGE ADMIN PASSWORD
    =============================== */
  
    const changeAdminPassword = (
      currentPassword,
      newPassword
    ) => {
      const savedPassword =
        localStorage.getItem(ADMIN_PASSWORD_KEY) ||
        DEFAULT_PASSWORD;
  
      if (currentPassword !== savedPassword) {
        return {
          success: false,
          message: "Current password is incorrect.",
        };
      }
  
      if (!newPassword) {
        return {
          success: false,
          message: "Please enter a new password.",
        };
      }
  
      if (newPassword.length < 6) {
        return {
          success: false,
          message:
            "New password must contain at least 6 characters.",
        };
      }
  
      if (currentPassword === newPassword) {
        return {
          success: false,
          message:
            "New password must be different from the current password.",
        };
      }
  
      localStorage.setItem(
        ADMIN_PASSWORD_KEY,
        newPassword
      );
  
      return {
        success: true,
        message: "Admin password changed successfully.",
      };
    };
  
    /* ===============================
        ADMIN LOGOUT
    =============================== */
  
    const logoutAdmin = () => {
      localStorage.removeItem(ADMIN_SESSION_KEY);
      setAdmin(null);
    };
  
    /* ===============================
        AUTH STATUS
    =============================== */
  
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
  
  /* ===============================
      CUSTOM HOOK
  =============================== */
  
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