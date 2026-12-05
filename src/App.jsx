import React, { Suspense, lazy } from "react";

import {
  HashRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

/* USER LAYOUT + PROTECTION */

import MainLayout from "./layouts/MainLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";

/* ADMIN LAYOUT + PROTECTION */

import AdminLayout from "./admin/layouts/AdminLayout";
import AdminProtectedRoute from "./admin/components/AdminProtectedRoute";
import { useAdminAuth } from "./admin/context/AdminAuthContext";

/* LAZY USER PAGES */

const Login = lazy(() => import("./user/pages/Login"));
const ForgotPassword = lazy(() => import("./user/pages/ForgotPassword"));
const Register = lazy(() => import("./user/pages/Register"));
const Contact = lazy(() => import("./user/pages/Contact"));

const Dashboard = lazy(() => import("./user/pages/Dashboard"));
const Announcements = lazy(() => import("./user/pages/Announcements"));
const Expenses = lazy(() => import("./user/pages/Expenses"));
const Income = lazy(() => import("./user/pages/Income"));
const Savings = lazy(() => import("./user/pages/Savings"));
const Goals = lazy(() => import("./user/pages/Goals"));
const Reports = lazy(() => import("./user/pages/Reports"));
const Profile = lazy(() => import("./user/pages/Profile"));
const Feedback = lazy(() => import("./user/pages/Feedback"));

/* LAZY SPENDWISE AI PAGES */

const AIAssistant = lazy(() => import("./user/pages/AIAssistant"));
const AIAnalysis = lazy(() => import("./user/pages/AIAnalysis"));
const AIUnusualExpenses = lazy(() => import("./user/pages/AIUnusualExpenses"));
const AISuggestions = lazy(() => import("./user/pages/AISuggestions"));
const AIChat = lazy(() => import("./user/pages/AIChat"));

/* LAZY ADMIN PAGES */

const AdminLogin = lazy(() => import("./admin/pages/AdminLogin"));
const AdminDashboard = lazy(() => import("./admin/pages/AdminDashboard"));
const Students = lazy(() => import("./admin/pages/Students"));
const StudentDetails = lazy(() => import("./admin/pages/StudentDetails"));
const ActivityLogs = lazy(() => import("./admin/pages/ActivityLogs"));
const NotificationDetails = lazy(() => import("./admin/pages/NotificationDetails"));
const AnnouncementsAdmin = lazy(() => import("./admin/pages/Announcements"));
const AdminSettings = lazy(() => import("./admin/pages/AdminSettings"));
const AdminFeedback = lazy(() => import("./admin/pages/AdminFeedback"));
const AdminContactMessages = lazy(() => import("./admin/pages/AdminContactMessages"));

const RouteLoader = () => (
  <div className="flex min-h-[60vh] items-center justify-center px-4">
    <div className="flex flex-col items-center gap-3">
      <div className="h-9 w-9 animate-spin rounded-full border-3 border-[#C6EBFD] border-t-[#7AACEB]" />
      <p className="text-xs font-semibold text-[#6B7280]">Loading...</p>
    </div>
  </div>
);

const HomeRedirect = () => {
  const { user, loading: authLoading } = useAuth();
  const { admin, loading: adminLoading } = useAdminAuth();

  if (authLoading || adminLoading) {
    return <RouteLoader />;
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  if (admin) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return <Navigate to="/login" replace />;
};

const PublicAuthRoute = ({ children, adminOnly = false }) => {
  const { user, loading: authLoading } = useAuth();
  const { admin, loading: adminLoading } = useAdminAuth();

  if (authLoading || adminLoading) {
    return <RouteLoader />;
  }

  if (adminOnly) {
    if (admin) {
      return <Navigate to="/admin/dashboard" replace />;
    }
    return children;
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  if (admin) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return children;
};

const App = () => {
  return (
    <HashRouter>
      <Suspense fallback={<RouteLoader />}>
        <Routes>

          {/* ROOT */}

          <Route
            path="/"
            element={<HomeRedirect />}
          />

          {/* PUBLIC ROUTES */}

          <Route
            path="/login"
            element={
              <PublicAuthRoute>
                <Login />
              </PublicAuthRoute>
            }
          />

          <Route
            path="/forgot-password"
            element={<ForgotPassword />}
          />

          <Route
            path="/register"
            element={
              <PublicAuthRoute>
                <Register />
              </PublicAuthRoute>
            }
          />

          <Route path="/contact" element={<Contact />} />

          {/* PROTECTED USER AREA */}

          <Route
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >

            <Route path="/dashboard" element={<Dashboard />} />

            <Route path="/announcements" element={<Announcements />} />

            <Route path="/expenses" element={<Expenses />} />

            <Route path="/income" element={<Income />} />

            <Route path="/savings" element={<Savings />} />

            <Route path="/goals" element={<Goals />} />

            <Route path="/reports" element={<Reports />} />

            {/* SPENDWISE AI */}

            <Route
              path="/ai-assistant"
              element={<AIAssistant />}
            />

            <Route
              path="/ai-assistant/analysis"
              element={<AIAnalysis />}
            />

            <Route
              path="/ai-assistant/unusual-expenses"
              element={<AIUnusualExpenses />}
            />

            <Route
              path="/ai-assistant/suggestions"
              element={<AISuggestions />}
            />

            <Route
              path="/ai-assistant/chat"
              element={<AIChat />}
            />

            <Route path="/feedback" element={<Feedback />} />

            <Route path="/profile" element={<Profile />} />

          </Route>

          {/* ADMIN LOGIN */}

          <Route
            path="/admin/login"
            element={
              <PublicAuthRoute adminOnly>
                <AdminLogin />
              </PublicAuthRoute>
            }
          />

          {/* PROTECTED ADMIN AREA */}

          <Route
            element={
              <AdminProtectedRoute>
                <AdminLayout />
              </AdminProtectedRoute>
            }
          >

            <Route path="/admin/dashboard" element={<AdminDashboard />} />

            <Route path="/admin/students" element={<Students />} />

            <Route path="/admin/students/:id" element={<StudentDetails />} />

            <Route path="/admin/activity" element={<ActivityLogs />} />

            <Route path="/admin/feedback" element={<AdminFeedback />} />

            <Route
              path="/admin/contact-messages"
              element={<AdminContactMessages />}
            />

            <Route
              path="/admin/notifications/:id"
              element={<NotificationDetails />}
            />

            <Route
              path="/admin/announcements"
              element={<AnnouncementsAdmin />}
            />

            <Route path="/admin/settings" element={<AdminSettings />} />

          </Route>

          {/* FALLBACK */}

          <Route
            path="*"
            element={<HomeRedirect />}
          />

        </Routes>
      </Suspense>
    </HashRouter>
  );
};

export default App;
