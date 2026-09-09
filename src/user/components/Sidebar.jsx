import { motion, AnimatePresence } from "framer-motion";
import { NavLink, useNavigate } from "react-router-dom";

import {
  FaHome,
  FaReceipt,
  FaWallet,
  FaPiggyBank,
  FaBullseye,
  FaChartBar,
  FaUser,
  FaBullhorn,
  FaTimes,
  FaSignOutAlt,
  FaChevronRight,
} from "react-icons/fa";

import { useAuth } from "../../context/AuthContext";

const Sidebar = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const menuItems = [
    {
      name: "Dashboard",
      path: "/dashboard",
      icon: FaHome,
    },
    {
      name: "Announcements",
      path: "/announcements",
      icon: FaBullhorn,
    },
    {
      name: "Expenses",
      path: "/expenses",
      icon: FaReceipt,
    },
    {
      name: "Income",
      path: "/income",
      icon: FaWallet,
    },
    {
      name: "Budget",
      path: "/budget",
      icon: FaChartBar,
    },
    {
      name: "Savings",
      path: "/savings",
      icon: FaPiggyBank,
    },
    {
      name: "Goals",
      path: "/goals",
      icon: FaBullseye,
    },
    {
      name: "Reports",
      path: "/reports",
      icon: FaChartBar,
    },
    {
      name: "Profile",
      path: "/profile",
      icon: FaUser,
    },
  ];

  const handleProfileClick = () => {
    onClose();
    navigate("/profile");
  };

  const handleLogout = () => {
    onClose();
    logout();
  };

  const sidebarContent = (
    <div className="flex min-h-full flex-col">
      {/* =================================
          HEADER / LOGO
      ================================== */}
      <div className="shrink-0 border-b border-white/50 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white shadow-md">
            <FaWallet className="text-xl text-[#7AACEB]" />
          </div>

          <div className="min-w-0">
            <h1 className="text-lg font-extrabold text-[#374151]">
              SpendWise
              <span className="text-[#EF99B4]">.</span>
            </h1>

            <p className="text-[10px] font-medium text-[#9CA3AF]">
              Student Finance
            </p>
          </div>

          {/* Mobile close button */}
          <button
            type="button"
            onClick={onClose}
            className="ml-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/70 text-[#9CA3AF] transition hover:bg-[#FCE2DA] hover:text-[#EF99B4] lg:hidden"
            aria-label="Close sidebar"
          >
            <FaTimes />
          </button>
        </div>
      </div>

      {/* =================================
          MAIN SIDEBAR CONTENT
      ================================== */}
      <div className="px-4">
        {/* =================================
            PROFILE CARD
        ================================== */}
        <div className="pt-5">
          <motion.button
            type="button"
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleProfileClick}
            className="group w-full rounded-2xl border border-white/70 bg-white/65 p-4 text-left shadow-sm backdrop-blur-md transition hover:bg-white/90 hover:shadow-md"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#7AACEB] to-[#EF99B4] text-white shadow-sm">
                <FaUser className="text-lg" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-extrabold text-[#374151]">
                  {user?.name || "Student"}
                </p>

                <p className="truncate text-[10px] text-[#9CA3AF]">
                  {user?.email || "student@example.com"}
                </p>
              </div>

              <FaChevronRight className="shrink-0 text-[10px] text-[#C4C9D0] transition group-hover:translate-x-1 group-hover:text-[#7AACEB]" />
            </div>

            <div className="mt-3 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]" />

              <span className="text-[10px] font-semibold text-[#6B7280]">
                Student Account
              </span>
            </div>
          </motion.button>
        </div>

        {/* =================================
            FINANCE MENU
        ================================== */}
        <div className="mt-7">
          <p className="mb-3 px-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#A3AAB4]">
            Finance
          </p>

          <nav className="space-y-1.5">
            {menuItems.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `group relative flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition-all duration-300 ${
                      isActive
                        ? "bg-gradient-to-r from-[#E8F5FF] to-[#FCE2DA] text-[#4773A9] shadow-sm"
                        : "text-[#6B7280] hover:bg-white/70 hover:text-[#374151]"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {/* Active indicator */}
                      {isActive && (
                        <motion.span
                          layoutId="student-sidebar-active"
                          className="absolute left-0 top-1/2 h-7 w-1 -translate-y-1/2 rounded-r-full bg-gradient-to-b from-[#7AACEB] to-[#EF99B4]"
                        />
                      )}

                      {/* Icon */}
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
                          isActive
                            ? "bg-white text-[#7AACEB] shadow-sm"
                            : "bg-white/50 text-[#9CA3AF] group-hover:bg-white group-hover:text-[#7AACEB]"
                        }`}
                      >
                        <Icon />
                      </div>

                      {/* Menu name */}
                      <span className="flex-1">
                        {item.name}
                      </span>

                      {/* Arrow */}
                      <FaChevronRight
                        className={`text-[9px] transition-all ${
                          isActive
                            ? "translate-x-0 text-[#7AACEB] opacity-100"
                            : "-translate-x-1 text-[#C4C9D0] opacity-0 group-hover:translate-x-0 group-hover:opacity-100"
                        }`}
                      />
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* =================================
            STAY UPDATED CARD
        ================================== */}
        <div className="mt-6 rounded-2xl border border-[#C6EBFD]/60 bg-gradient-to-br from-[#E8F5FF]/80 to-[#E0FFFA]/80 p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/80 text-[#7AACEB] shadow-sm">
              <FaBullhorn className="text-sm" />
            </div>

            <div>
              <p className="text-xs font-extrabold text-[#4773A9]">
                Stay updated
              </p>

              <p className="mt-1 text-[10px] leading-5 text-[#7B8794]">
                Check announcements regularly for important SpendWise
                updates.
              </p>
            </div>
          </div>
        </div>

        {/* Extra bottom spacing */}
        <div className="h-5" />
      </div>

      {/* =================================
          LOGOUT
      ================================== */}
      <div className="mt-auto shrink-0 border-t border-white/60 bg-white/20 p-4">
        <motion.button
          type="button"
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-red-400 transition hover:bg-red-50 hover:text-red-500"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50">
            <FaSignOutAlt />
          </div>

          <span>Logout</span>
        </motion.button>

        <p className="mt-3 text-center text-[9px] text-[#B7BDC5]">
          SpendWise Student • Personal Finance
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* =================================
          DESKTOP SIDEBAR
      ================================== */}
      <aside
        className="
          fixed
          inset-y-0
          left-0
          z-50
          hidden
          h-screen
          w-[270px]
          overflow-y-auto
          overscroll-contain
          border-r
          border-white/70
          bg-gradient-to-b
          from-[#F8FBFF]
          via-[#FFF9FC]
          to-[#F3FFFC]
          shadow-xl
          [scrollbar-width:thin]
          [scrollbar-color:#C6EBFD_transparent]
          lg:block
        "
      >
        {sidebarContent}
      </aside>

      {/* =================================
          MOBILE SIDEBAR
      ================================== */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Dark overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-sm lg:hidden"
            />

            {/* Mobile drawer */}
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{
                type: "spring",
                stiffness: 280,
                damping: 28,
              }}
              className="
                fixed
                inset-y-0
                left-0
                z-[70]
                h-screen
                w-[285px]
                overflow-y-auto
                overscroll-contain
                border-r
                border-white/70
                bg-gradient-to-b
                from-[#F8FBFF]
                via-[#FFF9FC]
                to-[#F3FFFC]
                shadow-2xl
                [scrollbar-width:thin]
                [scrollbar-color:#C6EBFD_transparent]
                lg:hidden
              "
            >
              {sidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default Sidebar;