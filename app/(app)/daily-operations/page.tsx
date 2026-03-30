"use client";

import { useCallback, useMemo, useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableCell, TableHead } from "@/components/ui/table";
import { Tabs } from "@/components/ui/tabs";
import {
  useDailyOperationsQuery,
  useProductsQuery,
  useStockMovementsQuery,
} from "@/hooks/use-business-data";
import { useDebounce } from "@/hooks/use-debounce";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";
import { useSavedFilters } from "@/hooks/use-saved-filters";
import { queryKeys } from "@/lib/api/query-keys";
import { downloadCsv, formatCurrency, formatDate, formatShortDate } from "@/lib/utils";
import { useFilterStore } from "@/stores/use-filter-store";

export default function DailyOperationsPage() {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [search, setSearch] = useState("");
  const [movementType, setMovementType] = useState<"all" | "in" | "out" | "adjustment">("all");

  const historyMode = useFilterStore((state) => state.historyMode);
  const setHistoryMode = useFilterStore((state) => state.setHistoryMode);

  const applySaved = useCallback((filters: Partial<Record<string, string>>) => {
    if (filters.date !== undefined) setDate(filters.date);
    if (filters.search !== undefined) setSearch(filters.search);
    if (
      filters.movementType === "all"
      || filters.movementType === "in"
      || filters.movementType === "out"
      || filters.movementType === "adjustment"
    ) {
      setMovementType(filters.movementType);
    }
    if (filters.historyMode === "daily" || filters.historyMode === "full") {
      setHistoryMode(filters.historyMode);
    }
  }, [setHistoryMode]);

  useSavedFilters(
    "daily-operations",
    { date, search, movementType, historyMode },
    applySaved,
  );

  const dailyQuery = useDailyOperationsQuery(new Date(date).toISOString());
  const productsQuery = useProductsQuery({
    search: "",
    categoryId: "all",
    stock: "all",
    sortBy: "name",
    page: 1,
    pageSize: 300,
  });

  const stockMovementsQuery = useStockMovementsQuery({
    productId: "all",
    type: movementType,
    dateFrom: historyMode === "daily" ? new Date(date).toISOString() : undefined,
    dateTo: historyMode === "daily" ? new Date(date).toISOString() : undefined,
  });

  useRealtimeSync({
    events: ["stock:changed", "ledger:changed", "dashboard:changed"],
    invalidateKeys: [queryKeys.daily(new Date(date).toISOString()), queryKeys.dashboard, ["stock"]],
    pollingMs: 25000,
  });

  const productMap = useMemo(
    () => new Map((productsQuery.data?.items ?? []).map((item) => [item.id, item.name])),
    [productsQuery.data?.items],
  );

  const debouncedSearch = useDebounce(search, 300);

  const movements = useMemo(() => {
    const needle = debouncedSearch.trim().toLowerCase();
    return (stockMovementsQuery.data ?? []).filter((movement) => {
      if (!needle) {
        return true;
      }
      const productName = productMap.get(movement.productId)?.toLowerCase() ?? "";
      return productName.includes(needle) || (movement.reason ?? "").toLowerCase().includes(needle);
    });
  }, [debouncedSearch, productMap, stockMovementsQuery.data]);

  const totals = useMemo(
    () =>
      movements.reduce(
        (acc, movement) => {
          if (movement.type === "in") acc.stockIn += movement.quantity;
          if (movement.type === "out") acc.stockOut += movement.quantity;
          if (movement.type === "adjustment") acc.adjustments += 1;
          return acc;
        },
        { stockIn: 0, stockOut: 0, adjustments: 0 },
      ),
    [movements],
  );

  const summary = dailyQuery.data;

  function exportCsv() {
    if (!movements.length) {
      return;
    }

    downloadCsv(
      `daily-operations-${date}.csv`,
      ["Date", "Product", "Type", "Quantity", "Reason"],
      movements.map((movement) => [
        formatDate(movement.createdAt),
        productMap.get(movement.productId) ?? movement.productId,
        movement.type,
        movement.quantity,
        movement.reason ?? "",
      ]),
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Daily Operations"
        description="Daily stock movement and accounting summary with fast drill-down"
        right={<Badge variant="neutral">Saved filters + CSV export enabled</Badge>}
      />

      <Card>
        <CardContent className="space-y-3 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Input
              type="date"
              className="w-56"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
            <Tabs
              value={historyMode}
              onChange={(value) => setHistoryMode(value as "daily" | "full")}
              tabs={[
                { value: "daily", label: "Daily View" },
                { value: "full", label: "Full History" },
              ]}
            />
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <Input
              placeholder="Search by product or reason"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <Select
              value={movementType}
              onChange={(event) =>
                setMovementType(event.target.value as "all" | "in" | "out" | "adjustment")
              }
            >
              <option value="all">All movement types</option>
              <option value="in">Stock In</option>
              <option value="out">Stock Out</option>
              <option value="adjustment">Adjustment</option>
            </Select>
            <Button variant="outline" onClick={exportCsv} disabled={!movements.length}>
              Export CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard title="Stock In" value={String(totals.stockIn)} />
        <StatCard title="Stock Out" value={String(totals.stockOut)} />
        <StatCard title="Adjustments" value={String(totals.adjustments)} />
        <StatCard title="Receivable" value={formatCurrency(summary?.receivable ?? 0)} />
        <StatCard title="Payable" value={formatCurrency(summary?.payable ?? 0)} />
      </div>

      <Card>
        <CardContent className="pt-5">
          <div className="mb-3 text-sm text-slate-500">
            {historyMode === "daily"
              ? `Showing activity for ${formatShortDate(new Date(date).toISOString())}`
              : "Showing full stock movement history"}
            <span className="ml-2 text-xs">({summary?.transactionCount ?? 0} total records today)</span>
          </div>

          {stockMovementsQuery.isLoading ? (
            <div className="grid gap-2">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-11 w-full rounded-lg" />
              ))}
            </div>
          ) : movements.length === 0 ? (
            <EmptyState
              title="No stock movement found"
              description="No entries match the selected date and filters."
            />
          ) : (
            <Table>
              <thead>
                <tr>
                  <TableHead>Date</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead>Reason</TableHead>
                </tr>
              </thead>
              <tbody>
                {movements.map((movement) => (
                  <tr key={movement.id}>
                    <TableCell>{formatDate(movement.createdAt)}</TableCell>
                    <TableCell>{productMap.get(movement.productId) ?? movement.productId}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          movement.type === "in"
                            ? "success"
                            : movement.type === "out"
                              ? "danger"
                              : "warning"
                        }
                      >
                        {movement.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">{movement.quantity}</TableCell>
                    <TableCell>{movement.reason || "-"}</TableCell>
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