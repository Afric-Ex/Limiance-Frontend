"use client";

import { Sidebar } from "@/src/components/shared/sidebar";
import { MobileBottomNav } from "@/src/components/shared/mobile-bottom-nav";
import { FCMInitializer } from "@/src/components/shared/fcm-initializer";
import { LiveChatWidget } from "@/src/components/support/live-chat-widget";
import { CSSProperties, ReactNode, useEffect, useState } from "react";

function DashboardLayout({ children }: { children: ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  useEffect(() => {
    try {
      setSidebarCollapsed(localStorage.getItem("limiance-sidebar-collapsed") === "true");
    } catch {
      // Storage may be unavailable.
    }
  }, []);
  const toggleSidebar = () => {
    const next = !sidebarCollapsed;
    setSidebarCollapsed(next);
    try {
      localStorage.setItem("limiance-sidebar-collapsed", String(next));
    } catch {
      // Keep the current session state.
    }
  };
  return (
    <div
      className="grid grid-cols-1 min-[1150px]:grid-cols-[var(--sidebar-width)_minmax(0,1fr)] pt-0 flex-1 overflow-auto max-[1150px]:pt-0 max-[1150px]:pb-[80px] min-h-0"
      style={{ "--sidebar-width": sidebarCollapsed ? "68px" : "19%" } as CSSProperties}
    >
      <FCMInitializer />
      <LiveChatWidget />

      <Sidebar collapsed={sidebarCollapsed} onToggle={toggleSidebar} />
      <div className="overflow-auto px-4 py-4 max-[728px]:px-3 min-h-0 min-w-0">
        {children}
      </div>
      <MobileBottomNav />
    </div>
  );
}

export default DashboardLayout;
