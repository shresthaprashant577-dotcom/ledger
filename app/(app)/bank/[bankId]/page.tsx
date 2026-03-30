"use client";

import { useCallback, useMemo, useState } from "react";
import { useParams } from "next/navigation";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableCell, TableHead } from "@/components/ui/table";
import { useAppToast } from "@/hooks/use-app-toast";
import {
  useAddBankTransactionMutation,
  useBankLedgerQuery,
} from "@/hooks/use-business-data";
import { useDebounce } from "@/hooks/use-debounce";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";
import { useSavedFilters } from "@/hooks/use-saved-filters";
import { queryKeys } from "@/lib/api/query-keys";
import { bankTransactionSchema } from "@/lib/schemas/bank-transaction";
import { downloadCsv, formatCurrency, formatDate, formatDateTime } from "@/lib/utils";

export default function BankLedgerPage() {
  const params = useParams<{ bankId: string }>();
  const bankId = params.bankId;
  const toast = useAppToast();

  const ledgerQuery = useBankLedgerQuery(bankId);
  const addMutation = useAddBankTransactionMutation();

  useRealtimeSync({
    events: ["bank:changed", "dashboard:changed"],
    invalidateKeys: [queryKeys.bankLedger(bankId), queryKeys.banks, queryKeys.dashboard],
    pollingMs: 25000,
  });

  const [open, setOpen] = useState(false);
  const [type, setType] = useState<"deposit" | "withdraw" | "cheque">("deposit");
  const [amount, setAmount] = useState("0");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [reference, setReference] = useState("");

  const [search, setSearch] = useState("");
  const [txType, setTxType] = useState<"all" | "deposit" | "withdraw" | "cheque">("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const applySaved = useCallback((filters: Partial<Record<string, string>>) => {
    if (filters.search !== undefined) setSearch(filters.search);
    if (
      filters.txType === "all"
      || filters.txType === "deposit"
      || filters.txType === "withdraw"
      || filters.txType === "cheque"
    ) {
      setTxType(filters.txType);
    }
    if (filters.dateFrom !== undefined) setDateFrom(filters.dateFrom);
    if (filters.dateTo !== undefined) setDateTo(filters.dateTo);
  }, []);

  useSavedFilters(
    `bank-ledger-${bankId}`,
    { search, txType, dateFrom, dateTo },
    applySaved,
  );

  const debouncedSearch = useDebounce(search, 300);

  async function submit() {
    const parsed = bankTransactionSchema.safeParse({
      bankId,
      type,
      amount: Number(amount),
      date,
      reference,
    });

    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid bank transaction");
      return;
    }

    try {
      await addMutation.mutateAsync({
        bankId,
        type,
        amount: Number(amount),
        date: new Date(date).toISOString(),
        reference,
      });
      toast.success("Bank transaction saved");
      setOpen(false);
      setType("deposit");
      setAmount("0");
      setDate(new Date().toISOString().slice(0, 10));
      setReference("");
    } catch (error) {
      toast.error("Save failed", error instanceof Error ? error.message : "Unknown error");
    }
  }

  const ledger = ledgerQuery.data;
  const rows = useMemo(() => {
    let list = [...(ledger?.transactions ?? [])];

    if (txType !== "all") {
      list = list.filter((transaction) => transaction.type === txType);
    }

    const needle = debouncedSearch.trim().toLowerCase();
    if (needle) {
      list = list.filter(
        (transaction) =>
          transaction.reference.toLowerCase().includes(needle)
          || transaction.createdBy.toLowerCase().includes(needle),
      );
    }

    if (dateFrom) {
      const from = new Date(dateFrom);
      list = list.filter((transaction) => new Date(transaction.date) >= from);
    }

    if (dateTo) {
      const to = new Date(dateTo);
      to.setHours(23, 59, 59, 999);
      list = list.filter((transaction) => new Date(transaction.date) <= to);
    }

    return list;
  }, [dateFrom, dateTo, debouncedSearch, ledger?.transactions, txType]);

  const filteredTotals = useMemo(
    () =>
      rows.reduce(
        (acc, transaction) => {
          if (transaction.type === "deposit") {
            acc.inflow += transaction.amount;
          } else {
            acc.outflow += transaction.amount;
          }
          return acc;
        },
        { inflow: 0, outflow: 0 },
      ),
    [rows],
  );

  function exportCsv() {
    if (!rows.length) {
      toast.error("No rows to export");
      return;
    }

    downloadCsv(
      `${ledger?.bank.name ?? "bank"}-ledger.csv`,
      ["Date", "Type", "Amount", "Reference", "Created By"],
      rows.map((transaction) => [
        formatDateTime(transaction.date),
        transaction.type,
        transaction.amount,
        transaction.reference,
        transaction.createdBy,
      ]),
    );
    toast.success("CSV exported");
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={ledger?.bank.name ?? "Bank Ledger"}
        description="Deposit, withdraw, and cheque entries with searchable transaction history"
        action={() => setOpen(true)}
        actionLabel="Add Transaction"
        right={<Badge variant="neutral">Saved filters + CSV export enabled</Badge>}
      />

      {ledgerQuery.isLoading ? (
        <div className="grid gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : ledger?.bank ? (
        <div className="grid gap-3 sm:grid-cols-3">
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs uppercase tracking-wide text-slate-500">Current Balance</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{formatCurrency(ledger.bank.balance)}</p>
              <p className="text-xs text-slate-500">A/C {ledger.bank.accountNumber}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs uppercase tracking-wide text-slate-500">Inflow (Filtered)</p>
              <p className="mt-1 text-2xl font-semibold text-emerald-700">{formatCurrency(filteredTotals.inflow)}</p>
              <p className="text-xs text-slate-500">Deposit entries</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs uppercase tracking-wide text-slate-500">Outflow (Filtered)</p>
              <p className="mt-1 text-2xl font-semibold text-rose-600">{formatCurrency(filteredTotals.outflow)}</p>
              <p className="text-xs text-slate-500">Withdraw + cheque entries</p>
            </CardContent>
          </Card>
        </div>
      ) : null}

      <Card>
        <CardContent className="space-y-3 pt-5">
          <div className="grid gap-3 md:grid-cols-4">
            <Input
              placeholder="Search by reference or creator"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <Select
              value={txType}
              onChange={(event) =>
                setTxType(event.target.value as "all" | "deposit" | "withdraw" | "cheque")
              }
            >
              <option value="all">All types</option>
              <option value="deposit">Deposit</option>
              <option value="withdraw">Withdraw</option>
              <option value="cheque">Cheque</option>
            </Select>
            <Input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} />
            <Input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => { setType("deposit"); setOpen(true); }}>
              + Deposit
            </Button>
            <Button variant="outline" onClick={() => { setType("withdraw"); setOpen(true); }}>
              + Withdraw
            </Button>
            <Button variant="outline" onClick={() => { setType("cheque"); setOpen(true); }}>
              + Cheque
            </Button>
            <Button variant="outline" onClick={exportCsv}>Export CSV</Button>
          </div>
        </CardContent>
      </Card>

      {ledgerQuery.isLoading ? (
        <div className="grid gap-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-11 w-full rounded-lg" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          title="No bank transactions found"
          description="Add a transaction or widen your filters to see activity."
          actionLabel="Add Deposit"
          onAction={() => {
            setType("deposit");
            setOpen(true);
          }}
        />
      ) : (
        <Card>
          <CardContent className="pt-5">
            <Table>
              <thead>
                <tr>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Impact</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>By</TableHead>
                </tr>
              </thead>
              <tbody>
                {rows.map((transaction) => (
                  <tr key={transaction.id}>
                    <TableCell>{formatDate(transaction.date)}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          transaction.type === "deposit"
                            ? "success"
                            : transaction.type === "withdraw"
                              ? "warning"
                              : "danger"
                        }
                      >
                        {transaction.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">{formatCurrency(transaction.amount)}</TableCell>
                    <TableCell
                      className={`text-right font-medium ${transaction.type === "deposit" ? "text-emerald-700" : "text-rose-600"}`}
                    >
                      {transaction.type === "deposit" ? "+" : "-"}{formatCurrency(transaction.amount)}
                    </TableCell>
                    <TableCell>{transaction.reference}</TableCell>
                    <TableCell>{transaction.createdBy}</TableCell>
                  </tr>
                ))}
              </tbody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add Bank Transaction"
        description="Post a bank entry quickly for daily cash-flow tracking"
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Type</label>
              <Select
                value={type}
                onChange={(event) =>
                  setType(event.target.value as "deposit" | "withdraw" | "cheque")
                }
              >
                <option value="deposit">Deposit</option>
                <option value="withdraw">Withdraw</option>
                <option value="cheque">Cheque</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Amount (NPR)</label>
              <Input type="number" value={amount} onChange={(event) => setAmount(event.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Date</label>
              <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Reference</label>
              <Input value={reference} onChange={(event) => setReference(event.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submit}>Save</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}