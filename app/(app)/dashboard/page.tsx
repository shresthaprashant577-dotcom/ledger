"use client";

import Link from "next/link";

import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useBanksQuery,
  useDashboardQuery,
  usePartiesQuery,
  useRecentPartiesQuery,
} from "@/hooks/use-business-data";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";
import { queryKeys } from "@/lib/api/query-keys";
import { formatCurrency } from "@/lib/utils";
import { useShellStore } from "@/stores/use-shell-store";

export default function DashboardPage() {
  const openQuickAction = useShellStore((state) => state.openQuickAction);
  const dashboardQuery = useDashboardQuery();
  const banksQuery = useBanksQuery();
  const recentPartiesQuery = useRecentPartiesQuery();
  const pinnedPartiesQuery = usePartiesQuery({
    search: "",
    pinnedOnly: true,
    status: "all",
    type: "all",
  });

  useRealtimeSync({
    events: ["dashboard:changed", "ledger:changed", "stock:changed", "bank:changed"],
    invalidateKeys: [queryKeys.dashboard, queryKeys.banks, ["recent-parties"], ["parties"]],
    pollingMs: 30000,
  });

  const summary = dashboardQuery.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Business Dashboard"
        description="Inventory, accounting, bank, and daily operations in one command center"
        right={
          <Badge variant="neutral" className="hidden sm:inline-flex">
            Last sync: realtime + 30s fallback
          </Badge>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Link href="/products" className="block">
          <StatCard
            title="Products"
            value={String(summary?.inventory.totalProducts ?? 0)}
            note={`Low: ${summary?.inventory.lowStock ?? 0} | Out: ${summary?.inventory.outOfStock ?? 0}`}
          />
        </Link>
        <Link href="/ledger" className="block">
          <StatCard
            title="Receivable"
            value={formatCurrency(summary?.accounting.totalReceivable ?? 0)}
            note={`Today C/D: ${formatCurrency(summary?.accounting.todayCredit ?? 0)} / ${formatCurrency(summary?.accounting.todayDebit ?? 0)}`}
          />
        </Link>
        <Link href="/ledger" className="block">
          <StatCard
            title="Payable"
            value={formatCurrency(summary?.accounting.totalPayable ?? 0)}
            note="Includes supplier balances"
          />
        </Link>
        <Link href="/bank" className="block">
          <StatCard
            title="Bank Balance"
            value={formatCurrency(summary?.bank.totalBankBalance ?? 0)}
            note={`${summary?.daily.todayTransactions ?? 0} transactions today`}
          />
        </Link>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Quick Actions</CardTitle>
            <p className="mt-1 text-sm text-slate-500">Minimal clicks for daily office work.</p>
          </div>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Button onClick={() => openQuickAction("party")} variant="outline">+ Add Party</Button>
          <Button onClick={() => openQuickAction("transaction")} variant="outline">+ Add Transaction</Button>
          <Button onClick={() => openQuickAction("stock")} variant="outline">+ Add Stock</Button>
          <Button onClick={() => openQuickAction("deposit")} variant="outline">+ Deposit</Button>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent Parties</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentPartiesQuery.isLoading
              ? Array.from({ length: 4 }).map((_, index) => (
                  <Skeleton key={index} className="h-14 w-full rounded-xl" />
                ))
              : (recentPartiesQuery.data ?? []).map((party) => (
                  <Link
                    key={party.id}
                    href={`/ledger/${party.id}`}
                    className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 transition hover:bg-slate-50"
                  >
                    <div>
                      <p className="font-medium text-slate-800">{party.name}</p>
                      <p className="text-xs text-slate-500">{party.phone}</p>
                    </div>
                    <Badge variant={party.currentBalance >= 0 ? "success" : "danger"}>
                      {formatCurrency(party.currentBalance)}
                    </Badge>
                  </Link>
                ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pinned Parties</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(pinnedPartiesQuery.data ?? []).map((party) => (
              <Link key={party.id} href={`/ledger/${party.id}`} className="block rounded-lg border border-slate-200 p-3 hover:bg-slate-50">
                <p className="text-sm font-medium text-slate-800">{party.name}</p>
                <p className="mt-1 text-xs text-slate-500">{formatCurrency(party.currentBalance)}</p>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Bank Summary</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          {(banksQuery.data ?? []).map((bank) => (
            <Link key={bank.id} href={`/bank/${bank.id}`} className="rounded-xl border border-slate-200 p-4 hover:bg-slate-50">
              <p className="font-semibold text-slate-800">{bank.name}</p>
              <p className="text-xs uppercase text-slate-500">{bank.type}</p>
              <p className="mt-2 text-xl font-semibold text-slate-900">{formatCurrency(bank.balance)}</p>
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
