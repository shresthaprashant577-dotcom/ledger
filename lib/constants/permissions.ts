import type { Permission, UserRole } from "@/lib/types";

export const ALL_PERMISSIONS: Permission[] = [
  "dashboard:view",
  "products:view",
  "products:manage",
  "categories:view",
  "categories:manage",
  "stock:view",
  "stock:manage",
  "parties:view",
  "parties:manage",
  "ledger:view",
  "ledger:manage",
  "bank:view",
  "bank:manage",
  "opening:manage",
  "daily:view",
  "users:view",
  "users:manage",
  "notifications:view",
  "audit:view",
];

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  super_admin: ALL_PERMISSIONS,
  admin: [
    "dashboard:view",
    "products:view",
    "products:manage",
    "categories:view",
    "categories:manage",
    "stock:view",
    "stock:manage",
    "parties:view",
    "parties:manage",
    "ledger:view",
    "ledger:manage",
    "bank:view",
    "bank:manage",
    "opening:manage",
    "daily:view",
    "users:view",
    "notifications:view",
    "audit:view",
  ],
  accountant: [
    "dashboard:view",
    "products:view",
    "categories:view",
    "stock:view",
    "parties:view",
    "parties:manage",
    "ledger:view",
    "ledger:manage",
    "bank:view",
    "bank:manage",
    "daily:view",
    "notifications:view",
  ],
};

export const ROUTE_PERMISSIONS: Array<{
  path: string;
  permission: Permission;
}> = [
  { path: "/dashboard", permission: "dashboard:view" },
  { path: "/products", permission: "products:view" },
  { path: "/categories", permission: "categories:view" },
  { path: "/stock", permission: "stock:view" },
  { path: "/parties", permission: "parties:view" },
  { path: "/ledger", permission: "ledger:view" },
  { path: "/bank", permission: "bank:view" },
  { path: "/opening-balance", permission: "opening:manage" },
  { path: "/daily-operations", permission: "daily:view" },
  { path: "/users/roles", permission: "users:view" },
  { path: "/notifications", permission: "notifications:view" },
];
