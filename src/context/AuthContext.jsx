import {
    createContext,
    useContext,
    useEffect,
    useState,
  } from "react";
  
  import { addActivityLog } from "../utils/activityLogger";
  
  const AuthContext = createContext(null);
  
  const USERS_KEY = "spendwise_users";
  const CURRENT_USER_KEY = "spendwise_current_user";
  
  export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
  
    /* ===============================
        Restore Logged-In User
    =============================== */
  
    useEffect(() => {
      try {
        const savedUser = localStorage.getItem(
          CURRENT_USER_KEY
        );
  
        if (savedUser) {
          const parsedUser = JSON.parse(savedUser);
  
          if (parsedUser?.id && parsedUser?.email) {
            setUser(parsedUser);
          } else {
            localStorage.removeItem(CURRENT_USER_KEY);
          }
        }
      } catch (error) {
        console.error(
          "Failed to restore user session:",
          error
        );
  
        localStorage.removeItem(CURRENT_USER_KEY);
      } finally {
        setLoading(false);
      }
    }, []);
  
    /* ===============================
        REGISTER
    =============================== */
  
    const register = ({
      name,
      email,
      password,
    }) => {
      const cleanName = name?.trim();
      const cleanEmail = email
        ?.trim()
        .toLowerCase();
  
      if (!cleanName || !cleanEmail || !password) {
        return {
          success: false,
          message: "Please fill in all fields.",
        };
      }
  
      if (password.length < 6) {
        return {
          success: false,
          message:
            "Password must be at least 6 characters.",
        };
      }
  
      try {
        const existingUsers = JSON.parse(
          localStorage.getItem(USERS_KEY) || "[]"
        );
  
        const alreadyExists = existingUsers.some(
          (existingUser) =>
            existingUser.email?.toLowerCase() ===
            cleanEmail
        );
  
        if (alreadyExists) {
          return {
            success: false,
            message:
              "An account with this email already exists.",
          };
        }
  
        const newUser = {
          id:
            typeof crypto !== "undefined" &&
            crypto.randomUUID
              ? crypto.randomUUID()
              : `user_${Date.now()}`,
  
          name: cleanName,
          email: cleanEmail,
          password,
  
          createdAt: new Date().toISOString(),
  
          role: "student",
        };
  
        const updatedUsers = [
          ...existingUsers,
          newUser,
        ];
  
        localStorage.setItem(
          USERS_KEY,
          JSON.stringify(updatedUsers)
        );
  
        /* Activity log */
  
        addActivityLog({
          type: "auth",
          title: "New Student Registered",
          message: `${cleanName} created a new SpendWise account.`,
          user: newUser,
          extra: {
            action: "register",
          },
        });
  
        return {
          success: true,
          message:
            "Registration successful. Please login.",
        };
      } catch (error) {
        console.error(
          "Registration failed:",
          error
        );
  
        return {
          success: false,
          message:
            "Something went wrong during registration.",
        };
      }
    };
  
    /* ===============================
        LOGIN
    =============================== */
  
    const login = (email, password) => {
      const cleanEmail = email
        ?.trim()
        .toLowerCase();
  
      if (!cleanEmail || !password) {
        return {
          success: false,
          message:
            "Please enter email and password.",
        };
      }
  
      try {
        const existingUsers = JSON.parse(
          localStorage.getItem(USERS_KEY) || "[]"
        );
  
        const foundUser = existingUsers.find(
          (existingUser) =>
            existingUser.email?.toLowerCase() ===
              cleanEmail &&
            existingUser.password === password
        );
  
        if (!foundUser) {
          return {
            success: false,
            message:
              "Invalid email or password.",
          };
        }
  
        /*
          Never store password inside
          the current session.
        */
  
        const loggedInUser = {
          id: foundUser.id,
          name: foundUser.name,
          email: foundUser.email,
          role: foundUser.role || "student",
          createdAt: foundUser.createdAt,
        };
  
        localStorage.setItem(
          CURRENT_USER_KEY,
          JSON.stringify(loggedInUser)
        );
  
        setUser(loggedInUser);
  
        /* Activity log */
  
        addActivityLog({
          type: "auth",
          title: "Student Logged In",
          message: `${loggedInUser.name} logged into SpendWise.`,
          user: loggedInUser,
          extra: {
            action: "login",
          },
        });
  
        return {
          success: true,
          message: "Login successful.",
          user: loggedInUser,
        };
      } catch (error) {
        console.error(
          "Login failed:",
          error
        );
  
        return {
          success: false,
          message:
            "Something went wrong during login.",
        };
      }
    };
  
    /* ===============================
        LOGOUT
    =============================== */
  
    const logout = () => {
      const loggedOutUser = user;
  
      if (loggedOutUser) {
        addActivityLog({
          type: "auth",
          title: "Student Logged Out",
          message: `${loggedOutUser.name} logged out of SpendWise.`,
          user: loggedOutUser,
          extra: {
            action: "logout",
          },
        });
      }
  
      localStorage.removeItem(
        CURRENT_USER_KEY
      );
  
      setUser(null);
    };
  
    /* ===============================
        AUTH STATUS
    =============================== */
  
    const isAuthenticated = Boolean(user);
  
    const value = {
      user,
      loading,
      register,
      login,
      logout,
      isAuthenticated,
    };
  
    return (
      <AuthContext.Provider value={value}>
        {children}
      </AuthContext.Provider>
    );
  };
  
  /* ===============================
      CUSTOM HOOK
  ================================ */
  
  export const useAuth = () => {
    const context = useContext(AuthContext);
  
    if (!context) {
      throw new Error(
        "useAuth must be used inside AuthProvider."
      );
    }
  
    return context;
  };