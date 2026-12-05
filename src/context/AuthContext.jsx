import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import { addActivityLog } from "../utils/activityLogger";

const AuthContext = createContext(null);

const API_URL = "/api";

const TOKEN_KEY = "spendwise_token";
const CURRENT_USER_KEY = "spendwise_current_user";
const USERS_KEY = "spendwise_users";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // =================================
  // SAVE USER SESSION
  // =================================

  const saveSession = (token, userData) => {
    const loggedInUser = {
      id: String(userData.id || userData._id),
      name: userData.name || "",
      email: userData.email || "",
      profileImage: userData.profileImage || "",
      role: "student",
    };

    localStorage.setItem(TOKEN_KEY, token);

    localStorage.setItem(
      CURRENT_USER_KEY,
      JSON.stringify(loggedInUser)
    );

    setUser(loggedInUser);

    return loggedInUser;
  };

  // =================================
  // CLEAR USER SESSION
  // =================================

  const clearSession = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(CURRENT_USER_KEY);
    setUser(null);
  };

  // =================================
  // ACTIVITY LOGGER
  // =================================

  const logActivity = (details) => {
    try {
      Promise.resolve(addActivityLog(details)).catch((error) => {
        console.error("Activity logging failed:", error);
      });
    } catch (error) {
      console.error("Activity logging failed:", error);
    }
  };

  // =================================
  // RESTORE AND VERIFY SESSION
  // =================================

  useEffect(() => {
    let cancelled = false;

    const restoreSession = async () => {
      localStorage.removeItem(USERS_KEY);

      const savedToken = localStorage.getItem(TOKEN_KEY);
      const savedUser = localStorage.getItem(CURRENT_USER_KEY);

      if (!savedToken || !savedUser) {
        clearSession();
        if (!cancelled) {
          setLoading(false);
        }
        return;
      }

      let parsedUser = null;

      try {
        parsedUser = JSON.parse(savedUser);
      } catch {
        clearSession();
        if (!cancelled) {
          setLoading(false);
        }
        return;
      }

      if (!parsedUser?.id || !parsedUser?.email) {
        clearSession();
        if (!cancelled) {
          setLoading(false);
        }
        return;
      }

      // Immediately restore cached session so refreshes or network hiccups never log out
      if (!cancelled) {
        setUser({
          ...parsedUser,
          id: String(parsedUser.id),
          profileImage: parsedUser.profileImage || "",
          role: "student",
        });
        setLoading(false);
      }

      try {
        const response = await fetch(
          `${API_URL}/user/financial-data`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${savedToken}`,
            },
          }
        );

        if (localStorage.getItem(TOKEN_KEY) !== savedToken) {
          return;
        }

        // Only clear session when the backend explicitly rejects the token or account
        if (
          response.status === 401 ||
          response.status === 403 ||
          response.status === 404
        ) {
          if (!cancelled) {
            clearSession();
          }
          return;
        }

        if (!response.ok) {
          return;
        }

        const data = await response.json().catch(() => null);

        if (!data || data.success === false) {
          return;
        }

        if (!cancelled && data.user) {
          const syncedUser = {
            ...parsedUser,
            ...data.user,
            id: String(data.user.id || parsedUser.id),
            profileImage:
              data.user.profileImage || parsedUser.profileImage || "",
            role: "student",
          };

          localStorage.setItem(
            CURRENT_USER_KEY,
            JSON.stringify(syncedUser)
          );
          setUser(syncedUser);
        }
      } catch (error) {
        // Keep saved session if server is cold-starting or network is temporarily offline
        console.error("Session restoration sync failed:", error);
      }
    };

    restoreSession();

    return () => {
      cancelled = true;
    };
  }, []);

  // =================================
  // REGISTER
  // =================================

  const register = async ({ name, email, password }) => {
    const cleanName = name?.trim();
    const cleanEmail = email?.trim().toLowerCase();

    if (!cleanName || !cleanEmail || !password) {
      return {
        success: false,
        message: "Please fill in all fields.",
      };
    }

    if (password.length < 6) {
      return {
        success: false,
        message: "Password must be at least 6 characters.",
      };
    }

    try {
      const response = await fetch(
        `${API_URL}/auth/register`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: cleanName,
            email: cleanEmail,
            password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: data.message || "Registration failed.",
        };
      }

      if (
        !data.token ||
        !data.user?.id ||
        !data.user?.email
      ) {
        return {
          success: false,
          message: "Invalid response from server. Please try again.",
        };
      }

      const registeredUser = saveSession(
        data.token,
        data.user
      );

      logActivity({
        type: "auth",
        title: "New Student Registered",
        message: `${registeredUser.name} created a new SpendWise account.`,
        user: registeredUser,
        extra: {
          action: "register",
        },
      });

      return {
        success: true,
        message: data.message || "Registration successful.",
        user: registeredUser,
      };
    } catch (error) {
      console.error("Registration failed:", error);

      return {
        success: false,
        message: "Unable to connect to the server. Please try again.",
      };
    }
  };

  // =================================
  // LOGIN
  // =================================

  const login = async (email, password) => {
    const cleanEmail = email?.trim().toLowerCase();

    if (!cleanEmail || !password) {
      return {
        success: false,
        message: "Please enter email and password.",
      };
    }

    try {
      const response = await fetch(
        `${API_URL}/auth/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: cleanEmail,
            password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: data.message || "Invalid email or password.",
        };
      }

      if (
        !data.token ||
        !data.user?.id ||
        !data.user?.email
      ) {
        return {
          success: false,
          message: "Invalid response from server. Please try again.",
        };
      }

      const loggedInUser = saveSession(
        data.token,
        data.user
      );

      logActivity({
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
        message: data.message || "Login successful.",
        user: loggedInUser,
      };
    } catch (error) {
      console.error("Login failed:", error);

      return {
        success: false,
        message: "Unable to connect to the server. Please try again.",
      };
    }
  };


  // =================================
  // GOOGLE LOGIN
  // =================================

  const googleLogin = async (credential) => {
    if (!credential) {
      return {
        success: false,
        message: "Google credential is missing.",
      };
    }

    try {
      const response = await fetch(
        `${API_URL}/auth/google`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ credential }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: data.message || "Google login failed.",
        };
      }

      if (!data.token || !data.user?.id || !data.user?.email) {
        return {
          success: false,
          message: "Invalid response from server.",
        };
      }

      const loggedInUser = saveSession(
        data.token,
        data.user
      );

      logActivity({
        type: "auth",
        title: "Student Logged In",
        message: `${loggedInUser.name} logged into SpendWise using Google.`,
        user: loggedInUser,
        extra: {
          action: "google_login",
        },
      });

      return {
        success: true,
        message: data.message || "Google login successful.",
        user: loggedInUser,
      };

    } catch (error) {
      console.error("Google login failed:", error);

      return {
        success: false,
        message: "Unable to connect to the server.",
      };
    }
  };

  // =================================
  // UPDATE PROFILE NAME
  // =================================

  const updateProfile = async (name) => {
    const cleanName = name?.trim();

    if (!cleanName) {
      return {
        success: false,
        message: "Please enter your name.",
      };
    }

    if (cleanName.length < 2) {
      return {
        success: false,
        message: "Name must contain at least 2 characters.",
      };
    }

    const token = localStorage.getItem(TOKEN_KEY);

    if (!token || !user) {
      return {
        success: false,
        message: "Your session has expired. Please login again.",
      };
    }

    try {
      const response = await fetch(
        `${API_URL}/user/profile`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: cleanName,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || data.success === false) {
        return {
          success: false,
          message: data.message || "Unable to update your profile.",
        };
      }

      const updatedUser = {
        ...user,
        ...(data.user || {}),
        id: String(
          data.user?.id ||
          data.user?._id ||
          user.id
        ),
        name: data.user?.name || cleanName,
        email: data.user?.email || user.email,
        role: "student",
      };

      localStorage.setItem(
        CURRENT_USER_KEY,
        JSON.stringify(updatedUser)
      );

      setUser(updatedUser);

      logActivity({
        type: "auth",
        title: "Profile Updated",
        message: `${updatedUser.name} updated their profile.`,
        user: updatedUser,
        extra: {
          action: "profile_update",
        },
      });

      return {
        success: true,
        message: data.message || "Profile name updated successfully.",
        user: updatedUser,
      };
    } catch (error) {
      console.error("Profile update failed:", error);

      return {
        success: false,
        message: "Unable to connect to the server. Please try again.",
      };
    }
  };

  // =================================
// UPLOAD PROFILE IMAGE
// =================================

const uploadProfileImage = async (file) => {
  const token = localStorage.getItem(TOKEN_KEY);

  if (!token || !user) {
    return {
      success: false,
      message: "Please login again.",
    };
  }

  if (!file) {
    return {
      success: false,
      message: "Please select an image.",
    };
  }

  const formData = new FormData();
  formData.append("profileImage", file);

  try {
    const response = await fetch(`${API_URL}/profile/image`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      return {
        success: false,
        message: data.message || "Image upload failed.",
      };
    }

    const updatedUser = {
      ...user,
      profileImage: data.profileImage || "",
    };

    localStorage.setItem(
      CURRENT_USER_KEY,
      JSON.stringify(updatedUser)
    );

    setUser(updatedUser);

    return {
      success: true,
      message: data.message,
      user: updatedUser,
    };
  } catch (error) {
    console.error("Profile image upload failed:", error);

    return {
      success: false,
      message: "Unable to upload image.",
    };
  }
};


// =================================
// REMOVE PROFILE IMAGE
// =================================

const removeProfileImage = async () => {
  const token = localStorage.getItem(TOKEN_KEY);

  if (!token || !user) {
    return {
      success: false,
      message: "Please login again.",
    };
  }

  try {
    const response = await fetch(`${API_URL}/profile/image`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      return {
        success: false,
        message: data.message || "Unable to remove image.",
      };
    }

    const updatedUser = {
      ...user,
      profileImage: "",
    };

    localStorage.setItem(
      CURRENT_USER_KEY,
      JSON.stringify(updatedUser)
    );

    setUser(updatedUser);

    return {
      success: true,
      message: data.message,
      user: updatedUser,
    };
  } catch (error) {
    console.error("Profile image removal failed:", error);

    return {
      success: false,
      message: "Unable to remove image.",
    };
  }
};

  // =================================
  // LOGOUT
  // =================================

  const logout = () => {
    const loggedOutUser = user;

    if (loggedOutUser) {
      logActivity({
        type: "auth",
        title: "Student Logged Out",
        message: `${loggedOutUser.name} logged out of SpendWise.`,
        user: loggedOutUser,
        extra: {
          action: "logout",
        },
      });
    }

    clearSession();
  };

  // =================================
  // AUTH STATUS
  // =================================

  const isAuthenticated = Boolean(user);

  const value = {
    user,
    loading,
    register,
    login,
    googleLogin,
    updateProfile,
    logout,
    isAuthenticated,
    uploadProfileImage,
    removeProfileImage,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// =================================
// CUSTOM AUTH HOOK
// =================================

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider."
    );
  }

  return context;
};