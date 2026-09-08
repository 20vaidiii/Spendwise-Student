import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

import {
  FaHome,
  FaUsers,
  FaBullhorn,
  FaHistory,
  FaCog,
  FaSignOutAlt,
  FaWallet,
  FaTimes,
  FaShieldAlt,
  FaUserCircle,
  FaChevronRight,
} from "react-icons/fa";

import { useAdminAuth } from "../context/AdminAuthContext";

const AdminSidebar = ({ isOpen, onClose }) => {
  const { admin, logoutAdmin } = useAdminAuth();
  const navigate = useNavigate();

  const menuItems = [
    {
      name: "Dashboard",
      path: "/admin/dashboard",
      icon: FaHome,
    },
    {
      name: "Students",
      path: "/admin/students",
      icon: FaUsers,
    },
    {
      name: "Announcements",
      path: "/admin/announcements",
      icon: FaBullhorn,
    },
    {
      name: "Activity Logs",
      path: "/admin/activity",
      icon: FaHistory,
    },
    {
      name: "Settings",
      path: "/admin/settings",
      icon: FaCog,
    },
  ];

  /* =========================================
      ADMIN PROFILE → SETTINGS
  ========================================= */

  const handleProfileClick = () => {
    onClose();
    navigate("/admin/settings");
  };

  /* =========================================
      LOGOUT
  ========================================= */

  const handleLogout = () => {
    logoutAdmin();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">

      {/* =====================================
          LOGO
      ===================================== */}

      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">

        <NavLink
          to="/admin/dashboard"
          onClick={onClose}
          className="flex items-center gap-3"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white shadow-lg">
            <FaWallet className="text-xl text-[#7AACEB]" />
          </div>

          <div>
            <h1 className="text-lg font-extrabold text-white">
              SpendWise
            </h1>

            <p className="text-xs font-medium text-white/50">
              Admin Panel
            </p>
          </div>
        </NavLink>

        {/* Mobile Close */}

        <button
          type="button"
          onClick={onClose}
          className="rounded-xl p-2 text-white/60 transition hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close sidebar"
        >
          <FaTimes />
        </button>
      </div>


      {/* =====================================
          ADMIN PROFILE
      ===================================== */}

      <div className="mx-4 mt-5">

        <motion.button
          type="button"
          whileHover={{
            scale: 1.01,
          }}
          whileTap={{
            scale: 0.98,
          }}
          onClick={handleProfileClick}
          className="group w-full rounded-2xl border border-white/10 bg-white/5 p-4 text-left transition-all hover:border-white/20 hover:bg-white/10"
          aria-label="Open admin settings"
        >

          <div className="flex items-center gap-3">

            {/* Avatar */}

            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#C6EBFD] to-[#E0FFFA] text-[#4773A9] shadow-sm transition group-hover:shadow-md">
              <FaUserCircle className="text-2xl" />
            </div>

            {/* Admin Information */}

            <div className="min-w-0 flex-1">

              <p className="truncate text-sm font-bold text-white">
                {admin?.name || "SpendWise Admin"}
              </p>

              <p className="truncate text-xs text-white/50">
                {admin?.email || "admin@spendwise.com"}
              </p>

            </div>

            {/* Settings Arrow */}

            <FaChevronRight className="shrink-0 text-xs text-white/30 transition-transform group-hover:translate-x-1 group-hover:text-white/70" />

          </div>

          {/* Status */}

          <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-emerald-300">

            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]" />

            Administrator

          </div>

          {/* Small Hint */}

          <p className="mt-2 text-[10px] text-white/30">
            Click to open account settings
          </p>

        </motion.button>

      </div>


      {/* =====================================
          NAVIGATION
      ===================================== */}

      <div className="mt-7 px-4">

        <p className="mb-3 px-2 text-[11px] font-bold uppercase tracking-[0.18em] text-white/35">
          Management
        </p>

        <nav className="space-y-2">

          {menuItems.map((item) => {

            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3 rounded-2xl px-4 py-3.5 text-sm font-semibold transition-all duration-300 ${
                    isActive
                      ? "bg-white text-[#4773A9] shadow-lg"
                      : "text-white/65 hover:bg-white/10 hover:text-white"
                  }`
                }
              >

                {({ isActive }) => (
                  <>

                    {/* Icon */}

                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                        isActive
                          ? "bg-[#E8F5FF] text-[#4773A9]"
                          : "bg-white/5 text-white/60 group-hover:bg-white/10 group-hover:text-white"
                      }`}
                    >
                      <Icon />
                    </div>

                    {/* Name */}

                    <span className="flex-1">
                      {item.name}
                    </span>

                    {/* Arrow */}

                    <FaChevronRight
                      className={`text-[10px] transition-transform ${
                        isActive
                          ? "translate-x-0 opacity-100"
                          : "-translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-70"
                      }`}
                    />

                  </>
                )}

              </NavLink>
            );

          })}

        </nav>

      </div>


      {/* =====================================
          SECURITY CARD
      ===================================== */}

      <div className="mx-4 mt-6 rounded-2xl border border-[#C6EBFD]/20 bg-gradient-to-br from-[#7AACEB]/20 to-[#E0FFFA]/10 p-4">

        <div className="flex items-start gap-3">

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10">
            <FaShieldAlt className="text-sm text-[#C6EBFD]" />
          </div>

          <div>

            <p className="text-xs font-bold text-white">
              Admin Access
            </p>

            <p className="mt-1 text-[11px] leading-5 text-white/45">
              You have administrator access to student financial
              management.
            </p>

          </div>

        </div>

      </div>


      {/* =====================================
          SPACER
      ===================================== */}

      <div className="flex-1" />


      {/* =====================================
          LOGOUT
      ===================================== */}

      <div className="border-t border-white/10 p-4">

        <motion.button
          type="button"
          whileHover={{
            scale: 1.01,
          }}
          whileTap={{
            scale: 0.98,
          }}
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-2xl px-4 py-3.5 text-sm font-semibold text-red-300 transition-all hover:bg-red-500/10 hover:text-red-200"
        >

          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-500/10">
            <FaSignOutAlt />
          </div>

          <span>
            Logout
          </span>

        </motion.button>

        <p className="mt-3 text-center text-[10px] text-white/25">
          SpendWise Student • Admin
        </p>

      </div>

    </div>
  );


  return (
    <>

      {/* =====================================
          DESKTOP SIDEBAR
      ===================================== */}

      <aside className="fixed inset-y-0 left-0 z-50 hidden w-[270px] bg-gradient-to-b from-[#182B49] via-[#203A60] to-[#14243D] shadow-2xl lg:block">

        {sidebarContent}

      </aside>


      {/* =====================================
          MOBILE SIDEBAR
      ===================================== */}

      <AnimatePresence>

        {isOpen && (
          <>

            {/* Overlay */}

            <motion.div
              initial={{
                opacity: 0,
              }}
              animate={{
                opacity: 1,
              }}
              exit={{
                opacity: 0,
              }}
              onClick={onClose}
              className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm lg:hidden"
            />


            {/* Drawer */}

            <motion.aside
              initial={{
                x: "-100%",
              }}
              animate={{
                x: 0,
              }}
              exit={{
                x: "-100%",
              }}
              transition={{
                type: "spring",
                stiffness: 280,
                damping: 28,
              }}
              className="fixed inset-y-0 left-0 z-[70] w-[285px] bg-gradient-to-b from-[#182B49] via-[#203A60] to-[#14243D] shadow-2xl lg:hidden"
            >

              {sidebarContent}

            </motion.aside>

          </>
        )}

      </AnimatePresence>

    </>
  );
};

export default AdminSidebar;