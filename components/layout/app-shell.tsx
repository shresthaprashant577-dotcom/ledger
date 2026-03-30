"use client";

import { AppSidebar } from "@/components/layout/app-sidebar";
import { QuickActionsModal } from "@/components/layout/quick-actions-modal";
import { Topbar } from "@/components/layout/topbar";
import { NotificationPanel } from "@/components/notifications/notification-panel";
import { useShellStore } from "@/stores/use-shell-store";

export function AppShell({ children }: { children: React.ReactNode }) {
  const collapsed = useShellStore((state) => state.sidebarCollapsed);

  return (
    <div className="flex min-h-screen bg-slate-100 text-slate-900">
      <AppSidebar collapsed={collapsed} />
      <div className="flex min-h-screen flex-1 flex-col">
        <Topbar />
        <main className="flex-1 bg-gradient-to-b from-slate-100 to-slate-50 px-5 py-6">
          <div className="mx-auto w-full max-w-[1400px]">{children}</div>
        </main>
      </div>
      <NotificationPanel />
      <QuickActionsModal />
    </div>
  );
}
