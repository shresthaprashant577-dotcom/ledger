import { ROLE_PERMISSIONS, ROUTE_PERMISSIONS } from "@/lib/constants/permissions";
import type { Permission, SessionUser, UserRole } from "@/lib/types";

export function buildUser(role: UserRole): SessionUser {
  return {
    id: `u_${role}`,
    name:
      role === "super_admin"
        ? "Super Admin"
        : role === "admin"
          ? "Office Admin"
          : "Lead Accountant",
    role,
    permissions: ROLE_PERMISSIONS[role],
  };
}

export function hasPermission(
  user: Pick<SessionUser, "permissions"> | null,
  permission: Permission,
) {
  if (!user) {
    return false;
  }

  return user.permissions.includes(permission);
}

export function canAccessRoute(user: SessionUser | null, pathname: string) {
  if (!user) {
    return false;
  }

  const requirement = ROUTE_PERMISSIONS.find((route) =>
    pathname.startsWith(route.path),
  );

  if (!requirement) {
    return true;
  }

  return hasPermission(user, requirement.permission);
}
