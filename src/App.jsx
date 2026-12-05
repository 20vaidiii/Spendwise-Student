
import React from "react";

import {
  HashRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

/* USER PAGES */

import Login from "./user/pages/Login";
import ForgotPassword from "./user/pages/ForgotPassword";
import Register from "./user/pages/Register";
import Contact from "./user/pages/Contact";

import Dashboard from "./user/pages/Dashboard";
import Announcements from "./user/pages/Announcements";
import Expenses from "./user/pages/Expenses";
import Income from "./user/pages/Income";
import Savings from "./user/pages/Savings";
import Goals from "./user/pages/Goals";
import Reports from "./user/pages/Reports";
import Profile from "./user/pages/Profile";
import Feedback from "./user/pages/Feedback";

/* SPENDWISE AI PAGES */

import AIAssistant from "./user/pages/AIAssistant";
import AIAnalysis from "./user/pages/AIAnalysis";
import AIUnusualExpenses from "./user/pages/AIUnusualExpenses";
import AISuggestions from "./user/pages/AISuggestions";
import AIChat from "./user/pages/AIChat";

/* USER LAYOUT + PROTECTION */

import MainLayout from "./layouts/MainLayout";
import ProtectedRoute from "./components/ProtectedRoute";

/* ADMIN PAGES */

import AdminLogin from "./admin/pages/AdminLogin";
import AdminDashboard from "./admin/pages/AdminDashboard";
import Students from "./admin/pages/Students";
import StudentDetails from "./admin/pages/StudentDetails";
import ActivityLogs from "./admin/pages/ActivityLogs";
import NotificationDetails from "./admin/pages/NotificationDetails";
import AnnouncementsAdmin from "./admin/pages/Announcements";
import AdminSettings from "./admin/pages/AdminSettings";
import AdminFeedback from "./admin/pages/AdminFeedback";
import AdminContactMessages from "./admin/pages/AdminContactMessages";

/* ADMIN LAYOUT + PROTECTION */

import AdminLayout from "./admin/layouts/AdminLayout";
import AdminProtectedRoute from "./admin/components/AdminProtectedRoute";

const App = () => {
  return (
    <HashRouter>
      <Routes>

        {/* ROOT */}

        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />

        {/* PUBLIC ROUTES */}

        <Route path="/login" element={<Login />} />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route path="/register" element={<Register />} />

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
          element={<AdminLogin />}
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
          element={<Navigate to="/login" replace />}
        />

      </Routes>
    </HashRouter>
  );
};

export default App;
