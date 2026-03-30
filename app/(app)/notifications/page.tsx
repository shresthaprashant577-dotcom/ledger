"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationsQuery,
} from "@/hooks/use-business-data";
import { useDebounce } from "@/hooks/use-debounce";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";
import { useSavedFilters } from "@/hooks/use-saved-filters";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDateTime } from "@/lib/utils";

export default function NotificationsPage() {
  const notificationsQuery = useNotificationsQuery();
  const markOne = useMarkNotificationReadMutation();
  const markAll = useMarkAllNotificationsReadMutation();

  useRealtimeSync({
    events: ["notifications:changed"],
    invalidateKeys: [queryKeys.notifications],
    pollingMs: 25000,
  });

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<"all" | "stock" | "accounting" | "bank" | "system">("all");
  const [priority, setPriority] = useState<"all" | "high" | "medium" | "low">("all");
  const [readFilter, setReadFilter] = useState<"all" | "unread" | "read">("all");

  const applySaved = useCallback((filters: Partial<Record<string, string>>) => {
    if (filters.search !== undefined) setSearch(filters.search);
    if (
      filters.category === "all"
      || filters.category === "stock"
      || filters.category === "accounting"
      || filters.category === "bank"
      || filters.category === "system"
    ) {
      setCategory(filters.category);
    }
    if (
      filters.priority === "all"
      || filters.priority === "high"
      || filters.priority === "medium"
      || filters.priority === "low"
    ) {
      setPriority(filters.priority);
    }
    if (filters.readFilter === "all" || filters.readFilter === "unread" || filters.readFilter === "read") {
      setReadFilter(filters.readFilter);
    }
  }, []);

  useSavedFilters(
    "notifications",
    { search, category, priority, readFilter },
    applySaved,
  );

  const debouncedSearch = useDebounce(search, 300);

  const rows = useMemo(() => {
    const needle = debouncedSearch.trim().toLowerCase();
    return (notificationsQuery.data ?? []).filter((item) => {
      if (category !== "all" && item.category !== category) {
        return false;
      }
      if (priority !== "all" && item.priority !== priority) {
        return false;
      }
      if (readFilter === "unread" && item.read) {
        return false;
      }
      if (readFilter === "read" && !item.read) {
        return false;
      }
      if (!needle) {
        return true;
      }
      return (
        item.title.toLowerCase().includes(needle)
        || item.message.toLowerCase().includes(needle)
        || item.category.toLowerCase().includes(needle)
      );
    });
  }, [category, debouncedSearch, notificationsQuery.data, priority, readFilter]);

  const summary = useMemo(
    () => ({
      total: rows.length,
      unread: rows.filter((item) => !item.read).length,
      high: rows.filter((item) => item.priority === "high").length,
    }),
    [rows],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notifications"
        description="Stock, accounting, and bank alerts with priority and read-status controls"
        right={
          <Badge variant={summary.unread > 0 ? "danger" : "success"}>
            {summary.unread} unread
          </Badge>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase tracking-wide text-slate-500">Visible Notifications</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{summary.total}</p>
            <p className="text-xs text-slate-500">After filters</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase tracking-wide text-slate-500">Unread</p>
            <p className="mt-1 text-2xl font-semibold text-rose-600">{summary.unread}</p>
            <p className="text-xs text-slate-500">Needs attention</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase tracking-wide text-slate-500">High Priority</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{summary.high}</p>
            <p className="text-xs text-slate-500">Critical events</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="space-y-3 pt-5">
          <div className="grid gap-3 md:grid-cols-4">
            <Input
              placeholder="Search title or message"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <Select
              value={category}
              onChange={(event) =>
                setCategory(event.target.value as "all" | "stock" | "accounting" | "bank" | "system")
              }
            >
              <option value="all">All categories</option>
              <option value="stock">Stock</option>
              <option value="accounting">Accounting</option>
              <option value="bank">Bank</option>
              <option value="system">System</option>
            </Select>
            <Select
              value={priority}
              onChange={(event) => setPriority(event.target.value as "all" | "high" | "medium" | "low")}
            >
              <option value="all">All priority</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </Select>
            <Select
              value={readFilter}
              onChange={(event) => setReadFilter(event.target.value as "all" | "unread" | "read")}
            >
              <option value="all">All status</option>
              <option value="unread">Unread only</option>
              <option value="read">Read only</option>
            </Select>
          </div>

          <div className="flex justify-end">
            <Button variant="outline" onClick={() => markAll.mutate()} disabled={markAll.isPending}>
              {markAll.isPending ? "Marking..." : "Mark all as read"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {notificationsQuery.isLoading ? (
        <div className="grid gap-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          title="No notifications found"
          description="No alerts match your selected filters."
        />
      ) : (
        <div className="space-y-3">
          {rows.map((item) => (
            <Card key={item.id} className={!item.read ? "border-blue-200 bg-blue-50/30" : ""}>
              <CardContent className="pt-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="info">{item.category}</Badge>
                  <Badge
                    variant={
                      item.priority === "high"
                        ? "danger"
                        : item.priority === "medium"
                          ? "warning"
                          : "neutral"
                    }
                  >
                    {item.priority}
                  </Badge>
                  {!item.read ? <Badge variant="success">Unread</Badge> : null}
                  <span className="ml-auto text-xs text-slate-400">{formatDateTime(item.createdAt)}</span>
                </div>
                <h3 className="mt-2 text-base font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{item.message}</p>
                <div className="mt-3 flex items-center gap-3">
                  {!item.read ? (
                    <Button variant="outline" size="sm" onClick={() => markOne.mutate(item.id)}>
                      Mark read
                    </Button>
                  ) : null}
                  {item.link ? (
                    <Link className="text-sm font-medium text-slate-700 underline" href={item.link}>
                      Open related page
                    </Link>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}