import { useState } from "react";
import { Outlet } from "react-router-dom";

import Navbar from "../user/components/Navbar";
import Sidebar from "../user/components/Sidebar";
import IncomeSetupModal from "../user/components/IncomeSetupModal";

const MainLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const openSidebar = () => {
    setSidebarOpen(true);
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-dvh overflow-x-clip">

      <Sidebar
        isOpen={sidebarOpen}
        onClose={closeSidebar}
      />

      <div className="min-h-screen lg:ml-[270px]">

        <Navbar
          onMenuClick={openSidebar}
        />

        <main className="min-h-[calc(100vh-65px)] px-4 pb-8 sm:px-6 lg:px-8">
          <Outlet />
        </main>

      </div>

      {/* Monthly Income Popup */}

      <IncomeSetupModal />

    </div>
  );
};

export default MainLayout;