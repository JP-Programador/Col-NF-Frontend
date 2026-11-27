import { useState } from "react";
import { Outlet } from "react-router-dom";

import Sidebar from "../components/layout/Sidebar";
import Topbar from "../components/layout/Topbar";
import UploadStatusBadge from "../components/upload/UploadStatusBadge";
import { PeriodProvider } from "../contexts/PeriodContext";

export default function MainLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <PeriodProvider>
      <div className="flex h-screen bg-colgate-bg">
        <Sidebar mobileOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <Topbar onMenuClick={() => setMobileMenuOpen(true)} />
          <main className="flex-1 overflow-y-auto px-3 pb-6 pt-4 sm:px-5 md:px-8">
            <div className="mx-auto w-full max-w-[1760px]">
              <Outlet />
            </div>
          </main>
        </div>
        <UploadStatusBadge />
      </div>
    </PeriodProvider>
  );
}
