import React from "react";

import {
  HashRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

/* ======================================================
    USER PAGES
====================================================== */

import Login from "./user/pages/Login";
import Register from "./user/pages/Register";
import Dashboard from "./user/pages/Dashboard";
import Announcements from "./user/pages/Announcements";
import Expenses from "./user/pages/Expenses";
import Income from "./user/pages/Income";
import Budget from "./user/pages/Budget";
import Savings from "./user/pages/Savings";
import Goals from "./user/pages/Goals";
import Reports from "./user/pages/Reports";
import Profile from "./user/pages/Profile";

/* ======================================================
    USER LAYOUT + PROTECTION
====================================================== */

import MainLayout from "./layouts/MainLayout";
import ProtectedRoute from "./components/ProtectedRoute";

/* ======================================================
    ADMIN PAGES
====================================================== */

import AdminLogin from "./admin/pages/AdminLogin";
import AdminDashboard from "./admin/pages/AdminDashboard";
import Students from "./admin/pages/Students";
import StudentDetails from "./admin/pages/StudentDetails";
import ActivityLogs from "./admin/pages/ActivityLogs";
import AnnouncementsAdmin from "./admin/pages/Announcements";
import AdminSettings from "./admin/pages/AdminSettings";

/* ======================================================
    ADMIN LAYOUT + PROTECTION
====================================================== */

import AdminLayout from "./admin/layouts/AdminLayout";
import AdminProtectedRoute from "./admin/components/AdminProtectedRoute";

const App = () => {
  return (
    <HashRouter>

      <Routes>

        {/* ==================================================
            ROOT
        ================================================== */}

        <Route
          path="/"
          element={
            <Navigate
              to="/login"
              replace
            />
          }
        />

        {/* ==================================================
            USER AUTH
        ================================================== */}

        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/register"
          element={<Register />}
        />

        {/* ==================================================
            PROTECTED USER AREA
        ================================================== */}

        <Route
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >

          {/* DASHBOARD */}

          <Route
            path="/dashboard"
            element={<Dashboard />}
          />

          {/* ANNOUNCEMENTS */}

          <Route
            path="/announcements"
            element={<Announcements />}
          />

          {/* EXPENSES */}

          <Route
            path="/expenses"
            element={<Expenses />}
          />

          {/* INCOME */}

          <Route
            path="/income"
            element={<Income />}
          />

          {/* BUDGET */}

          <Route
            path="/budget"
            element={<Budget />}
          />

          {/* SAVINGS */}

          <Route
            path="/savings"
            element={<Savings />}
          />

          {/* GOALS */}

          <Route
            path="/goals"
            element={<Goals />}
          />

          {/* REPORTS */}

          <Route
            path="/reports"
            element={<Reports />}
          />

          {/* PROFILE */}

          <Route
            path="/profile"
            element={<Profile />}
          />

        </Route>

        {/* ==================================================
            ADMIN LOGIN
        ================================================== */}

        <Route
          path="/admin/login"
          element={<AdminLogin />}
        />

        {/* ==================================================
            PROTECTED ADMIN AREA
        ================================================== */}

        <Route
          element={
            <AdminProtectedRoute>
              <AdminLayout />
            </AdminProtectedRoute>
          }
        >

          {/* ADMIN DASHBOARD */}

          <Route
            path="/admin/dashboard"
            element={<AdminDashboard />}
          />

          {/* STUDENTS */}

          <Route
            path="/admin/students"
            element={<Students />}
          />

          {/* STUDENT DETAILS */}

          <Route
            path="/admin/students/:id"
            element={<StudentDetails />}
          />

          {/* ACTIVITY LOGS */}

          <Route
            path="/admin/activity"
            element={<ActivityLogs />}
          />

          {/* ADMIN ANNOUNCEMENTS */}

          <Route
            path="/admin/announcements"
            element={<AnnouncementsAdmin />}
          />

          {/* ADMIN SETTINGS */}

          <Route
            path="/admin/settings"
            element={<AdminSettings />}
          />

        </Route>

        {/* ==================================================
            FALLBACK
        ================================================== */}

        <Route
          path="*"
          element={
            <Navigate
              to="/login"
              replace
            />
          }
        />

      </Routes>

    </HashRouter>
  );
};

export default App;