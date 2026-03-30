"use client";

import { useCallback, useMemo, useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableCell, TableHead } from "@/components/ui/table";
import { useAuditLogsQuery, useUsersRolesQuery } from "@/hooks/use-business-data";
import { useDebounce } from "@/hooks/use-debounce";
import { useSavedFilters } from "@/hooks/use-saved-filters";
import { ROLE_PERMISSIONS } from "@/lib/constants/permissions";
import { downloadCsv, formatDateTime } from "@/lib/utils";

function normalizeRole(role: string) {
  return role.replaceAll("_", " ");
}

export default function UsersRolesPage() {
  const usersQuery = useUsersRolesQuery();
  const auditQuery = useAuditLogsQuery();

  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "super_admin" | "admin" | "accountant">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [auditSearch, setAuditSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("all");

  const applySaved = useCallback((filters: Partial<Record<string, string>>) => {
    if (filters.userSearch !== undefined) setUserSearch(filters.userSearch);
    if (
      filters.roleFilter === "all"
      || filters.roleFilter === "super_admin"
      || filters.roleFilter === "admin"
      || filters.roleFilter === "accountant"
    ) {
      setRoleFilter(filters.roleFilter);
    }
    if (filters.statusFilter === "all" || filters.statusFilter === "active" || filters.statusFilter === "inactive") {
      setStatusFilter(filters.statusFilter);
    }
    if (filters.auditSearch !== undefined) setAuditSearch(filters.auditSearch);
    if (filters.actionFilter !== undefined) setActionFilter(filters.actionFilter);
  }, []);

  useSavedFilters(
    "users-roles",
    { userSearch, roleFilter, statusFilter, auditSearch, actionFilter },
    applySaved,
  );

  const userSearchDebounced = useDebounce(userSearch, 300);
  const auditSearchDebounced = useDebounce(auditSearch, 300);

  const users = useMemo(() => {
    const needle = userSearchDebounced.trim().toLowerCase();
    return (usersQuery.data ?? []).filter((user) => {
      if (roleFilter !== "all" && user.role !== roleFilter) {
        return false;
      }
      if (statusFilter !== "all" && user.status !== statusFilter) {
        return false;
      }
      if (!needle) {
        return true;
      }
      return (
        user.name.toLowerCase().includes(needle)
        || user.role.toLowerCase().includes(needle)
        || user.status.toLowerCase().includes(needle)
      );
    });
  }, [roleFilter, statusFilter, userSearchDebounced, usersQuery.data]);

  const auditActions = useMemo(
    () => Array.from(new Set((auditQuery.data ?? []).map((item) => item.action))).sort(),
    [auditQuery.data],
  );

  const auditRows = useMemo(() => {
    const needle = auditSearchDebounced.trim().toLowerCase();
    return (auditQuery.data ?? []).filter((entry) => {
      if (actionFilter !== "all" && entry.action !== actionFilter) {
        return false;
      }
      if (!needle) {
        return true;
      }
      return (
        entry.action.toLowerCase().includes(needle)
        || entry.entity.toLowerCase().includes(needle)
        || entry.by.toLowerCase().includes(needle)
      );
    });
  }, [actionFilter, auditQuery.data, auditSearchDebounced]);

  const userSummary = useMemo(
    () => ({
      total: users.length,
      active: users.filter((user) => user.status === "active").length,
      admins: users.filter((user) => user.role === "admin" || user.role === "super_admin").length,
    }),
    [users],
  );

  function exportAuditCsv() {
    if (!auditRows.length) {
      return;
    }

    downloadCsv(
      "audit-log.csv",
      ["Time", "Action", "Entity", "Entity ID", "By"],
      auditRows.map((entry) => [
        formatDateTime(entry.at),
        entry.action,
        entry.entity,
        entry.entityId,
        entry.by,
      ]),
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Users & Roles"
        description="Role-based access visibility, permission matrix, and audit-friendly trace logs"
        right={<Badge variant="neutral">Security + audit controls</Badge>}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase tracking-wide text-slate-500">Users</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{userSummary.total}</p>
            <p className="text-xs text-slate-500">Filtered records</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase tracking-wide text-slate-500">Active</p>
            <p className="mt-1 text-2xl font-semibold text-emerald-700">{userSummary.active}</p>
            <p className="text-xs text-slate-500">Currently enabled users</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase tracking-wide text-slate-500">Admin Level</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{userSummary.admins}</p>
            <p className="text-xs text-slate-500">Super admin + admin</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase tracking-wide text-slate-500">Audit Entries</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{auditRows.length}</p>
            <p className="text-xs text-slate-500">After filters</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Users</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 md:grid-cols-3">
            <Input
              placeholder="Search users"
              value={userSearch}
              onChange={(event) => setUserSearch(event.target.value)}
            />
            <Select
              value={roleFilter}
              onChange={(event) =>
                setRoleFilter(event.target.value as "all" | "super_admin" | "admin" | "accountant")
              }
            >
              <option value="all">All roles</option>
              <option value="super_admin">Super Admin</option>
              <option value="admin">Admin</option>
              <option value="accountant">Accountant</option>
            </Select>
            <Select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as "all" | "active" | "inactive")}
            >
              <option value="all">All status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </Select>
          </div>

          {usersQuery.isLoading ? (
            <div className="grid gap-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-10 w-full rounded-lg" />
              ))}
            </div>
          ) : users.length === 0 ? (
            <EmptyState
              title="No users found"
              description="Try a broader search or reset filters."
            />
          ) : (
            <Table>
              <thead>
                <tr>
                  <TableHead>Name</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <TableCell>{user.name}</TableCell>
                    <TableCell>
                      <Badge variant="info">{normalizeRole(user.role)}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.status === "active" ? "success" : "warning"}>
                        {user.status}
                      </Badge>
                    </TableCell>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Permissions Matrix</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          {Object.entries(ROLE_PERMISSIONS).map(([role, permissions]) => (
            <div key={role} className="rounded-xl border border-slate-200 p-3">
              <h3 className="text-sm font-semibold text-slate-900">{normalizeRole(role)}</h3>
              <ul className="mt-2 space-y-1 text-xs text-slate-600">
                {permissions.map((permission) => (
                  <li key={permission}>- {permission}</li>
                ))}
              </ul>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Audit Log</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 md:grid-cols-3">
            <Input
              placeholder="Search action, entity, user"
              value={auditSearch}
              onChange={(event) => setAuditSearch(event.target.value)}
            />
            <Select value={actionFilter} onChange={(event) => setActionFilter(event.target.value)}>
              <option value="all">All actions</option>
              {auditActions.map((action) => (
                <option key={action} value={action}>
                  {action}
                </option>
              ))}
            </Select>
            <Button variant="outline" onClick={exportAuditCsv} disabled={!auditRows.length}>
              Export CSV
            </Button>
          </div>

          {auditQuery.isLoading ? (
            <div className="grid gap-2">
              {Array.from({ length: 5 }).map((_, index) => (
                <Skeleton key={index} className="h-10 w-full rounded-lg" />
              ))}
            </div>
          ) : auditRows.length === 0 ? (
            <EmptyState
              title="No audit entries found"
              description="No records match the selected filters."
            />
          ) : (
            <Table>
              <thead>
                <tr>
                  <TableHead>Time</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Entity</TableHead>
                  <TableHead>By</TableHead>
                </tr>
              </thead>
              <tbody>
                {auditRows.map((entry) => (
                  <tr key={entry.id}>
                    <TableCell>{formatDateTime(entry.at)}</TableCell>
                    <TableCell>{entry.action}</TableCell>
                    <TableCell>{entry.entity}</TableCell>
                    <TableCell>{entry.by}</TableCell>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}