import type { Permission } from "@/lib/types";

export interface NavItem {
  label: string;
  href: string;
  permission: Permission;
}

export const navItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", permission: "dashboard:view" },
  { label: "Products", href: "/products", permission: "products:view" },
  { label: "Categories", href: "/categories", permission: "categories:view" },
  { label: "Stock", href: "/stock", permission: "stock:view" },
  { label: "Parties", href: "/parties", permission: "parties:view" },
  { label: "Ledger", href: "/ledger", permission: "ledger:view" },
  { label: "Bank", href: "/bank", permission: "bank:view" },
  { label: "Opening", href: "/opening-balance", permission: "opening:manage" },
  { label: "Daily", href: "/daily-operations", permission: "daily:view" },
  { label: "Roles", href: "/users/roles", permission: "users:view" },
  {
    label: "Notifications",
    href: "/notifications",
    permission: "notifications:view",
  },
];
