import { useState } from "react";
import { Outlet } from "react-router-dom";
import { TeacherSidebar } from "./TeacherSidebar";
import { TeacherHeader } from "./TeacherHeader";

export function TeacherLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
  const closeSidebar = () => setIsSidebarOpen(false);
  const toggleSidebarCollapse = () =>
    setIsSidebarCollapsed(!isSidebarCollapsed);

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <TeacherSidebar
        isOpen={isSidebarOpen}
        onClose={closeSidebar}
        onToggleCollapse={toggleSidebarCollapse}
        isCollapsed={isSidebarCollapsed}
      />

      <div
        className={`flex-1 flex flex-col min-w-0 ${
          isSidebarCollapsed ? "lg:pl-16" : "lg:pl-64"
        }`}
      >
        <TeacherHeader
          onMenuClick={toggleSidebar}
          isSidebarCollapsed={isSidebarCollapsed}
          onToggleSidebarCollapse={toggleSidebarCollapse}
        />

        <main className="flex-1 p-4 lg:p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
