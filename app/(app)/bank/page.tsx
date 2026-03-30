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
import { useBanksQuery } from "@/hooks/use-business-data";
import { useDebounce } from "@/hooks/use-debounce";
import { useSavedFilters } from "@/hooks/use-saved-filters";
import { formatCurrency } from "@/lib/utils";
import { useShellStore } from "@/stores/use-shell-store";

export default function BankPage() {
  const [search, setSearch] = useState("");
  const [type, setType] = useState<"all" | "current" | "savings">("all");
  const [sortBy, setSortBy] = useState<"name" | "balanceDesc" | "balanceAsc">("balanceDesc");

  const applySaved = useCallback((filters: Partial<Record<string, string>>) => {
    if (filters.search !== undefined) setSearch(filters.search);
    if (filters.type === "all" || filters.type === "current" || filters.type === "savings") {
      setType(filters.type);
    }
    if (
      filters.sortBy === "name"
      || filters.sortBy === "balanceDesc"
      || filters.sortBy === "balanceAsc"
    ) {
      setSortBy(filters.sortBy);
    }
  }, []);

  useSavedFilters("banks", { search, type, sortBy }, applySaved);

  const debouncedSearch = useDebounce(search, 300);
  const banksQuery = useBanksQuery();
  const openQuickAction = useShellStore((state) => state.openQuickAction);

  const rows = useMemo(() => {
    let list = [...(banksQuery.data ?? [])];

    if (type !== "all") {
      list = list.filter((bank) => bank.type === type);
    }

    const needle = debouncedSearch.trim().toLowerCase();
    if (needle) {
      list = list.filter(
        (bank) =>
          bank.name.toLowerCase().includes(needle)
          || bank.accountNumber.toLowerCase().includes(needle),
      );
    }

    if (sortBy === "name") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === "balanceAsc") {
      list.sort((a, b) => a.balance - b.balance);
    } else {
      list.sort((a, b) => b.balance - a.balance);
    }

    return list;
  }, [banksQuery.data, debouncedSearch, sortBy, type]);

  const summary = useMemo(
    () =>
      rows.reduce(
        (acc, bank) => {
          acc.total += bank.balance;
          if (bank.type === "current") {
            acc.current += 1;
          } else {
            acc.savings += 1;
          }
          return acc;
        },
        { total: 0, current: 0, savings: 0 },
      ),
    [rows],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Bank Accounts"
        description="Track balances, filter accounts, and open any bank ledger in one click"
        action={() => openQuickAction("deposit")}
        actionLabel="Quick Deposit"
        right={<Badge variant="neutral">Saved filters enabled</Badge>}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase tracking-wide text-slate-500">Total Balance</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{formatCurrency(summary.total)}</p>
            <p className="text-xs text-slate-500">Across filtered accounts</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase tracking-wide text-slate-500">Current Accounts</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{summary.current}</p>
            <p className="text-xs text-slate-500">Operational banking</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase tracking-wide text-slate-500">Savings Accounts</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{summary.savings}</p>
            <p className="text-xs text-slate-500">Reserve balances</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="grid gap-3 pt-5 md:grid-cols-3">
          <Input
            placeholder="Search by bank or account number"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select
            value={type}
            onChange={(event) => setType(event.target.value as "all" | "current" | "savings")}
          >
            <option value="all">All types</option>
            <option value="current">Current</option>
            <option value="savings">Savings</option>
          </Select>
          <Select
            value={sortBy}
            onChange={(event) =>
              setSortBy(event.target.value as "name" | "balanceDesc" | "balanceAsc")
            }
          >
            <option value="balanceDesc">Balance high-low</option>
            <option value="balanceAsc">Balance low-high</option>
            <option value="name">Name A-Z</option>
          </Select>
        </CardContent>
      </Card>

      {banksQuery.isLoading ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-40 rounded-2xl" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          title="No bank accounts found"
          description="Try a broader filter or add transactions from quick actions."
          actionLabel="Quick Deposit"
          onAction={() => openQuickAction("deposit")}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((bank) => (
            <Card key={bank.id} className="transition hover:-translate-y-0.5 hover:shadow-md">
              <CardContent className="space-y-4 pt-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-slate-900">{bank.name}</h3>
                  <Badge variant={bank.type === "current" ? "info" : "neutral"}>{bank.type}</Badge>
                </div>
                <p className="text-xs text-slate-500">Account: {bank.accountNumber}</p>
                <p className="text-2xl font-semibold text-slate-900">{formatCurrency(bank.balance)}</p>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => openQuickAction("deposit", { targetId: bank.id })}
                  >
                    Deposit
                  </Button>
                  <Link href={`/bank/${bank.id}`} className="w-full">
                    <Button className="w-full">Open Ledger</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
