"use client";

import { useCallback, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import { LedgerBalanceStrip } from "@/components/ledger/ledger-balance-strip";
import { LedgerEntryModal } from "@/components/ledger/ledger-entry-modal";
import { VirtualLedgerTable } from "@/components/ledger/virtual-ledger-table";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Drawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useAppToast } from "@/hooks/use-app-toast";
import {
  useAddPartyTransactionMutation,
  usePartyLedgerQuery,
  useVoidPartyTransactionMutation,
} from "@/hooks/use-business-data";
import { useDebounce } from "@/hooks/use-debounce";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";
import { useSavedFilters } from "@/hooks/use-saved-filters";
import { queryKeys } from "@/lib/api/query-keys";
import { hasPermission } from "@/lib/auth/access";
import type { LedgerTransaction } from "@/lib/types";
import { downloadCsv, formatCurrency, formatDate } from "@/lib/utils";
import { useSessionStore } from "@/stores/use-session-store";

export default function PartyLedgerPage() {
  const params = useParams<{ partyId: string }>();
  const partyId = params.partyId;
  const router = useRouter();
  const toast = useAppToast();

  const user = useSessionStore((state) => state.user);
  const canManage = hasPermission(user, "ledger:manage");

  const [search, setSearch] = useState("");
  const [type, setType] = useState<"all" | "credit" | "debit">("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [entryType, setEntryType] = useState<"credit" | "debit">("credit");
  const [entryOpen, setEntryOpen] = useState(false);
  const [activeTx, setActiveTx] = useState<LedgerTransaction | null>(null);

  const applySaved = useCallback((filters: Partial<Record<string, string>>) => {
    if (filters.search !== undefined) setSearch(filters.search);
    if (filters.type === "all" || filters.type === "credit" || filters.type === "debit") {
      setType(filters.type);
    }
    if (filters.dateFrom !== undefined) setDateFrom(filters.dateFrom);
    if (filters.dateTo !== undefined) setDateTo(filters.dateTo);
  }, []);

  useSavedFilters(
    `ledger-${partyId}`,
    { search, type, dateFrom, dateTo },
    applySaved,
  );

  const debouncedSearch = useDebounce(search, 300);

  const ledgerQuery = usePartyLedgerQuery(partyId, {
    search: debouncedSearch,
    type,
    dateFrom: dateFrom ? new Date(dateFrom).toISOString() : undefined,
    dateTo: dateTo ? new Date(dateTo).toISOString() : undefined,
  });

  const addMutation = useAddPartyTransactionMutation(partyId);
  const voidMutation = useVoidPartyTransactionMutation(partyId);

  useRealtimeSync({
    events: ["ledger:changed", "dashboard:changed"],
    invalidateKeys: [["ledger", partyId], ["parties"], queryKeys.dashboard],
    pollingMs: 25000,
  });

  async function onAdd(payload: {
    amount: number;
    type: "credit" | "debit";
    date: string;
    description: string;
    remarks: string;
  }) {
    await addMutation.mutateAsync({
      ...payload,
      status: "posted",
    });
  }

  async function onVoid(transactionId: string) {
    if (!window.confirm("Void this transaction? It will remain audit-visible.")) {
      return;
    }

    try {
      await voidMutation.mutateAsync(transactionId);
      toast.success("Transaction voided");
    } catch (error) {
      toast.error("Could not void", error instanceof Error ? error.message : "Unknown error");
    }
  }

  function openEntry(typeToOpen: "credit" | "debit") {
    setEntryType(typeToOpen);
    setEntryOpen(true);
  }

  function exportCsv() {
    if (!rows.length) {
      toast.error("No rows to export");
      return;
    }

    downloadCsv(
      `${ledger?.party.name ?? "ledger"}-statement.csv`,
      ["Date", "Voucher", "Description", "Credit", "Debit", "Balance", "Status"],
      rows.map((row) => [
        formatDate(row.date),
        row.voucherNumber,
        row.description,
        row.type === "credit" && row.status !== "void" ? row.amount : "",
        row.type === "debit" && row.status !== "void" ? row.amount : "",
        row.runningBalance,
        row.status,
      ]),
    );
    toast.success("CSV exported");
  }

  const ledger = ledgerQuery.data;
  const rows = ledger?.transactions ?? [];

  return (
    <div className="space-y-5 print:p-0">
      <PageHeader
        title="Party Ledger"
        description="Sticky balance summary, fast entry modal, virtualized table, and print-ready statement"
        right={<Badge variant="neutral">Saved filters + CSV export enabled</Badge>}
      />

      {ledger?.party ? (
        <LedgerBalanceStrip
          partyName={ledger.party.name}
          openingBalance={ledger.openingBalance}
          currentBalance={ledger.currentBalance}
          creditTotal={ledger.creditTotal}
          debitTotal={ledger.debitTotal}
        />
      ) : null}

      <Card className="print:hidden">
        <CardContent className="flex flex-wrap items-center gap-2 pt-5">
          <Button onClick={() => openEntry("credit")}>+ Credit</Button>
          <Button variant="success" onClick={() => openEntry("debit")}>+ Debit</Button>
          <Button variant="outline" onClick={() => window.print()}>
            Print
          </Button>
          <Button variant="outline" onClick={exportCsv}>
            Export CSV
          </Button>
          <Button variant="ghost" onClick={() => router.push("/ledger")}>Back</Button>
        </CardContent>
      </Card>

      <Card className="print:hidden">
        <CardContent className="grid gap-3 pt-5 md:grid-cols-4">
          <Input
            placeholder="Search voucher, description, creator"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select value={type} onChange={(event) => setType(event.target.value as "all" | "credit" | "debit") }>
            <option value="all">All types</option>
            <option value="credit">Credit</option>
            <option value="debit">Debit</option>
          </Select>
          <Input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} />
          <Input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} />
        </CardContent>
      </Card>

      {rows.length === 0 ? (
        <EmptyState
          title="No transactions found"
          description="Use fast entry buttons to add credit/debit transactions."
          actionLabel="Add Credit"
          onAction={() => openEntry("credit")}
        />
      ) : (
        <VirtualLedgerTable
          rows={rows}
          onVoid={onVoid}
          canManage={canManage}
          onSelect={setActiveTx}
        />
      )}

      <Drawer
        open={Boolean(activeTx)}
        onClose={() => setActiveTx(null)}
        title="Transaction Details"
      >
        {activeTx ? (
          <div className="space-y-3 text-sm">
            <Detail label="Date" value={formatDate(activeTx.date)} />
            <Detail label="Voucher" value={activeTx.voucherNumber} />
            <Detail label="Description" value={activeTx.description} />
            <Detail label="Type" value={activeTx.type} />
            <Detail label="Amount" value={formatCurrency(activeTx.amount)} />
            <Detail label="Running balance" value={formatCurrency(activeTx.runningBalance)} />
            <Detail label="Created by" value={activeTx.createdBy} />
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="text-xs uppercase text-slate-500">Status</p>
              <Badge
                className="mt-1"
                variant={
                  activeTx.status === "posted"
                    ? "success"
                    : activeTx.status === "draft"
                      ? "warning"
                      : "danger"
                }
              >
                {activeTx.status}
              </Badge>
            </div>
          </div>
        ) : null}
      </Drawer>

      <LedgerEntryModal
        open={entryOpen}
        onClose={() => setEntryOpen(false)}
        onSubmit={onAdd}
        defaultType={entryType}
      />

      <section className="hidden print:block">
        <h1 className="text-xl font-semibold">Ledger Statement</h1>
        <p className="mt-1 text-sm">{ledger?.party.name}</p>
        <p className="mt-1 text-xs text-slate-600">
          Opening: {formatCurrency(ledger?.openingBalance ?? 0)} | Closing: {formatCurrency(ledger?.currentBalance ?? 0)}
        </p>
        <table className="mt-3 w-full border-collapse text-xs">
          <thead>
            <tr>
              <th className="border px-2 py-1 text-left">Date</th>
              <th className="border px-2 py-1 text-left">Voucher</th>
              <th className="border px-2 py-1 text-left">Description</th>
              <th className="border px-2 py-1 text-right">Credit</th>
              <th className="border px-2 py-1 text-right">Debit</th>
              <th className="border px-2 py-1 text-right">Balance</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="border px-2 py-1">{formatDate(row.date)}</td>
                <td className="border px-2 py-1">{row.voucherNumber}</td>
                <td className="border px-2 py-1">{row.description}</td>
                <td className="border px-2 py-1 text-right">
                  {row.type === "credit" && row.status !== "void" ? formatCurrency(row.amount) : "-"}
                </td>
                <td className="border px-2 py-1 text-right">
                  {row.type === "debit" && row.status !== "void" ? formatCurrency(row.amount) : "-"}
                </td>
                <td className="border px-2 py-1 text-right">{formatCurrency(row.runningBalance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 p-3">
      <p className="text-xs uppercase text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-medium text-slate-900">{value}</p>
    </div>
  );
}
