"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  BookOpen,
  Building2,
  ChartNoAxesCombined,
  CircleDollarSign,
  ClipboardList,
  LayoutDashboard,
  Package,
  PackagePlus,
  ShoppingCart,
  Users,
  Wrench,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { navItems } from "@/lib/constants/navigation";
import { hasPermission } from "@/lib/auth/access";
import { cn } from "@/lib/utils";
import { useSessionStore } from "@/stores/use-session-store";

type IconType = React.ComponentType<{ className?: string }>;

const icons: Record<string, IconType> = {
  Dashboard: LayoutDashboard,
  Products: Package,
  Categories: Wrench,
  Stock: PackagePlus,
  Parties: Users,
  Ledger: BookOpen,
  Bank: Building2,
  Opening: ShoppingCart,
  Daily: ChartNoAxesCombined,
  Roles: ClipboardList,
  Notifications: Bell,
};

export function AppSidebar({ collapsed }: { collapsed: boolean }) {
  const pathname = usePathname();
  const user = useSessionStore((state) => state.user);

  return (
    <aside
      className={cn(
        "sticky top-0 h-screen border-r border-slate-200 bg-white transition-all",
        collapsed ? "w-20" : "w-68",
      )}
    >
      <div className="flex h-16 items-center gap-2 border-b border-slate-100 px-4">
        <div className="rounded-lg bg-slate-900 p-1.5 text-white">
          <CircleDollarSign className="h-4 w-4" />
        </div>
        {!collapsed ? (
          <div>
            <span className="font-semibold text-slate-900">Ledger ERP</span>
            <p className="text-[11px] text-slate-500">Inventory + Accounting</p>
          </div>
        ) : null}
      </div>

      <nav className="space-y-1 p-3">
        {navItems
          .filter((item) => hasPermission(user, item.permission))
          .map((item) => {
            const active = pathname.startsWith(item.href);
            const Icon = icons[item.label];

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                  active
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                )}
              >
                <Icon className={cn("h-4 w-4", active ? "text-white" : "text-slate-500")} />
                {!collapsed ? <span>{item.label}</span> : null}
              </Link>
            );
          })}
      </nav>

      <div className="absolute bottom-0 w-full border-t border-slate-100 p-3">
        {!collapsed && user ? (
          <div className="space-y-1 rounded-xl bg-slate-50 px-3 py-2 text-xs">
            <p className="font-semibold text-slate-700">{user.name}</p>
            <Badge variant="info" className="w-fit">
              {user.role.replace("_", " ")}
            </Badge>
          </div>
        ) : null}
      </div>
    </aside>
  );
}
