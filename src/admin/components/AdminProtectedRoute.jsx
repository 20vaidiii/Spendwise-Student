import { Navigate, useLocation } from "react-router-dom";
import { useAdminAuth } from "../context/AdminAuthContext";

const AdminProtectedRoute = ({ children }) => {
  const { admin, loading } = useAdminAuth();
  const location = useLocation();

  // =====================================
  // Loading State
  // =====================================
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#FCE2DA] via-[#E0FFFA] to-[#C6EBFD]">
        <div className="text-center">

          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white/80 text-2xl shadow-lg backdrop-blur-xl">
            🔐
          </div>

          <p className="mt-4 text-sm font-semibold text-[#6B7280]">
            Checking admin access...
          </p>

          <div className="mx-auto mt-4 h-1.5 w-32 overflow-hidden rounded-full bg-white/60">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-[#7AACEB]" />
          </div>

        </div>
      </div>
    );
  }

  // =====================================
  // Admin Not Logged In
  // =====================================
  if (!admin) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{
          from: location.pathname,
        }}
      />
    );
  }

  // =====================================
  // Extra Role Protection
  // =====================================
  if (admin.role !== "admin") {
    return (
      <Navigate
        to="/admin/login"
        replace
      />
    );
  }

  // =====================================
  // Authorized Admin
  // =====================================
  return children;
};

export default AdminProtectedRoute;