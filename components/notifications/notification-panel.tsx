"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import {
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationsQuery,
} from "@/hooks/use-business-data";
import { formatShortDate } from "@/lib/utils";
import { useShellStore } from "@/stores/use-shell-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export function NotificationPanel() {
  const open = useShellStore((state) => state.notificationPanelOpen);
  const setOpen = useShellStore((state) => state.setNotificationPanelOpen);

  const notificationsQuery = useNotificationsQuery();
  const markOne = useMarkNotificationReadMutation();
  const markAll = useMarkAllNotificationsReadMutation();

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");

  const notifications = useMemo(() => {
    const key = query.trim().toLowerCase();
    return (notificationsQuery.data ?? []).filter((item) => {
      if (category !== "all" && item.category !== category) {
        return false;
      }
      if (!key) {
        return true;
      }
      return [item.title, item.message].join(" ").toLowerCase().includes(key);
    });
  }, [category, notificationsQuery.data, query]);

  return (
    <Drawer open={open} onClose={() => setOpen(false)} title="Notifications">
      <div className="mb-4 space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-500">Stock, accounting, bank and system events</p>
          <Button variant="outline" size="sm" onClick={() => markAll.mutate()}>
            Mark all read
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search notifications"
          />
          <Select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="all">All categories</option>
            <option value="stock">Stock</option>
            <option value="accounting">Accounting</option>
            <option value="bank">Bank</option>
            <option value="system">System</option>
          </Select>
        </div>
      </div>
      <div className="space-y-3">
        {notifications.map((item) => (
          <div
            key={item.id}
            className="rounded-xl border border-slate-200 p-3"
            role="button"
            tabIndex={0}
            onClick={() => markOne.mutate(item.id)}
          >
            <div className="mb-2 flex items-center gap-2">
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
              <Badge variant="info">{item.category}</Badge>
              {!item.read ? <Badge variant="success">Unread</Badge> : null}
              <span className="ml-auto text-xs text-slate-400">
                {formatShortDate(item.createdAt)}
              </span>
            </div>
            <p className="text-sm font-semibold text-slate-900">{item.title}</p>
            <p className="mt-1 text-sm text-slate-500">{item.message}</p>
            {item.link ? (
              <Link
                href={item.link}
                className="mt-2 inline-block text-xs font-medium text-slate-700 underline"
              >
                Open related page
              </Link>
            ) : null}
          </div>
        ))}
      </div>
    </Drawer>
  );
}
