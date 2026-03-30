"use client";

import { useMemo, useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs } from "@/components/ui/tabs";
import { useAppToast } from "@/hooks/use-app-toast";
import {
  useApplyOpeningBalanceMutation,
  useOpeningSnapshotQuery,
} from "@/hooks/use-business-data";
import { formatCurrency } from "@/lib/utils";

const steps = [
  { value: "1", label: "Opening Stock" },
  { value: "2", label: "Parties" },
  { value: "3", label: "Receivable/Payable" },
  { value: "4", label: "Bank Balance" },
];

function toNumber(value: string, fallback = 0) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

export default function OpeningBalancePage() {
  const toast = useAppToast();
  const snapshotQuery = useOpeningSnapshotQuery();
  const applyMutation = useApplyOpeningBalanceMutation();

  const [step, setStep] = useState("1");

  const [stockEdits, setStockEdits] = useState<Record<string, number>>({});
  const [partyEdits, setPartyEdits] = useState<Record<string, number>>({});
  const [bankEdits, setBankEdits] = useState<Record<string, number>>({});
  const [receivableOverride, setReceivableOverride] = useState<string>("");
  const [payableOverride, setPayableOverride] = useState<string>("");

  const stockRows = useMemo(() => snapshotQuery.data?.stock ?? [], [snapshotQuery.data?.stock]);
  const partyRows = useMemo(() => snapshotQuery.data?.parties ?? [], [snapshotQuery.data?.parties]);
  const bankRows = useMemo(() => snapshotQuery.data?.banks ?? [], [snapshotQuery.data?.banks]);

  const calculatedTotals = useMemo(
    () =>
      partyRows.reduce(
        (acc, party) => {
          const value = partyEdits[party.partyId] ?? party.openingBalance;
          if (value >= 0) {
            acc.receivable += value;
          } else {
            acc.payable += Math.abs(value);
          }
          return acc;
        },
        { receivable: 0, payable: 0 },
      ),
    [partyEdits, partyRows],
  );

  const receivable =
    receivableOverride === "" ? calculatedTotals.receivable : toNumber(receivableOverride);
  const payable = payableOverride === "" ? calculatedTotals.payable : toNumber(payableOverride);

  const summary = useMemo(
    () => ({
      totalStockItems: stockRows.length,
      totalStockQuantity: stockRows.reduce(
        (total, row) => total + (stockEdits[row.productId] ?? row.quantity),
        0,
      ),
      totalParties: partyRows.length,
      totalBankAccounts: bankRows.length,
      totalBankBalance: bankRows.reduce(
        (total, row) => total + (bankEdits[row.bankId] ?? row.amount),
        0,
      ),
    }),
    [bankEdits, bankRows, partyRows.length, stockEdits, stockRows],
  );

  const stepIndex = Number(step);

  function resetCurrentStep() {
    if (step === "1") {
      setStockEdits({});
      return;
    }
    if (step === "2") {
      setPartyEdits({});
      return;
    }
    if (step === "3") {
      setReceivableOverride("");
      setPayableOverride("");
      return;
    }
    setBankEdits({});
  }

  async function saveAll() {
    try {
      await applyMutation.mutateAsync({
        stock: stockRows.map((row) => ({
          productId: row.productId,
          quantity: Math.max(0, stockEdits[row.productId] ?? row.quantity),
        })),
        parties: partyRows.map((row) => ({
          partyId: row.partyId,
          openingBalance: partyEdits[row.partyId] ?? row.openingBalance,
        })),
        receivablePayable: { receivable: Math.max(0, receivable), payable: Math.max(0, payable) },
        banks: bankRows.map((row) => ({
          bankId: row.bankId,
          amount: Math.max(0, bankEdits[row.bankId] ?? row.amount),
        })),
      });
      toast.success("Opening balances applied");
    } catch (error) {
      toast.error(
        "Could not save opening balances",
        error instanceof Error ? error.message : "Unknown error",
      );
    }
  }

  const hasData = stockRows.length || partyRows.length || bankRows.length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Opening Balance Wizard"
        description="Step-by-step setup for stock, parties, receivable/payable, and bank balances"
        right={<Badge variant="neutral">Onboarding setup mode</Badge>}
      />

      {snapshotQuery.isLoading ? (
        <div className="grid gap-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-16 w-full rounded-xl" />
          ))}
        </div>
      ) : !hasData ? (
        <EmptyState
          title="No opening snapshot available"
          description="Seed mock data first or refresh to generate opening setup rows."
        />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs uppercase tracking-wide text-slate-500">Stock Items</p>
                <p className="mt-1 text-2xl font-semibold text-slate-900">{summary.totalStockItems}</p>
                <p className="text-xs text-slate-500">Qty total: {summary.totalStockQuantity}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs uppercase tracking-wide text-slate-500">Parties</p>
                <p className="mt-1 text-2xl font-semibold text-slate-900">{summary.totalParties}</p>
                <p className="text-xs text-slate-500">Receivable ledger sources</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs uppercase tracking-wide text-slate-500">Receivable / Payable</p>
                <p className="mt-1 text-sm font-semibold text-emerald-700">{formatCurrency(receivable)}</p>
                <p className="text-sm font-semibold text-rose-600">{formatCurrency(payable)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs uppercase tracking-wide text-slate-500">Bank Balance</p>
                <p className="mt-1 text-2xl font-semibold text-slate-900">{formatCurrency(summary.totalBankBalance)}</p>
                <p className="text-xs text-slate-500">{summary.totalBankAccounts} accounts</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardContent className="space-y-3 pt-5">
              <Tabs value={step} onChange={setStep} tabs={steps} className="w-full" />
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
                <span>
                  Step {stepIndex} of 4: <span className="font-medium text-slate-800">{steps[stepIndex - 1]?.label}</span>
                </span>
                <Button variant="ghost" size="sm" onClick={resetCurrentStep}>
                  Reset this step
                </Button>
              </div>
            </CardContent>
          </Card>

          {step === "1" ? (
            <Card>
              <CardHeader>
                <CardTitle>Step 1: Opening Stock</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {stockRows.map((row) => (
                  <div
                    key={row.productId}
                    className="grid gap-3 rounded-lg border border-slate-200 p-3 md:grid-cols-3"
                  >
                    <p className="font-medium text-slate-800">{row.name}</p>
                    <Input
                      type="number"
                      min={0}
                      value={stockEdits[row.productId] ?? row.quantity}
                      onChange={(event) =>
                        setStockEdits((prev) => ({
                          ...prev,
                          [row.productId]: Math.max(0, toNumber(event.target.value)),
                        }))
                      }
                    />
                    <p className="text-sm text-slate-500">Opening quantity</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : null}

          {step === "2" ? (
            <Card>
              <CardHeader>
                <CardTitle>Step 2: Party Opening Balance</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {partyRows.map((row) => (
                  <div
                    key={row.partyId}
                    className="grid gap-3 rounded-lg border border-slate-200 p-3 md:grid-cols-3"
                  >
                    <p className="font-medium text-slate-800">{row.name}</p>
                    <Input
                      type="number"
                      value={partyEdits[row.partyId] ?? row.openingBalance}
                      onChange={(event) =>
                        setPartyEdits((prev) => ({
                          ...prev,
                          [row.partyId]: toNumber(event.target.value),
                        }))
                      }
                    />
                    <p className="text-sm text-slate-500">Positive: receivable, Negative: payable</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : null}

          {step === "3" ? (
            <Card>
              <CardHeader>
                <CardTitle>Step 3: Receivable / Payable</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3 md:grid-cols-2">
                <div className="rounded-lg border border-slate-200 p-4">
                  <p className="text-xs uppercase text-slate-500">Receivable (NPR)</p>
                  <Input
                    type="number"
                    min={0}
                    value={receivableOverride === "" ? receivable : receivableOverride}
                    onChange={(event) => setReceivableOverride(event.target.value)}
                  />
                </div>
                <div className="rounded-lg border border-slate-200 p-4">
                  <p className="text-xs uppercase text-slate-500">Payable (NPR)</p>
                  <Input
                    type="number"
                    min={0}
                    value={payableOverride === "" ? payable : payableOverride}
                    onChange={(event) => setPayableOverride(event.target.value)}
                  />
                </div>
              </CardContent>
            </Card>
          ) : null}

          {step === "4" ? (
            <Card>
              <CardHeader>
                <CardTitle>Step 4: Bank Opening Balance</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {bankRows.map((row) => (
                  <div
                    key={row.bankId}
                    className="grid gap-3 rounded-lg border border-slate-200 p-3 md:grid-cols-3"
                  >
                    <p className="font-medium text-slate-800">{row.name}</p>
                    <Input
                      type="number"
                      min={0}
                      value={bankEdits[row.bankId] ?? row.amount}
                      onChange={(event) =>
                        setBankEdits((prev) => ({
                          ...prev,
                          [row.bankId]: Math.max(0, toNumber(event.target.value)),
                        }))
                      }
                    />
                    <p className="text-sm text-slate-500">Opening amount (NPR)</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-5">
              <div className="text-sm text-slate-500">
                {summary.totalStockItems} products, {summary.totalParties} parties, {summary.totalBankAccounts}
                {" "}
                bank accounts configured.
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setStep(String(Math.max(1, stepIndex - 1)))}
                  disabled={step === "1" || applyMutation.isPending}
                >
                  Previous
                </Button>
                {step !== "4" ? (
                  <Button
                    onClick={() => setStep(String(Math.min(4, stepIndex + 1)))}
                    disabled={applyMutation.isPending}
                  >
                    Next
                  </Button>
                ) : (
                  <Button onClick={saveAll} disabled={applyMutation.isPending}>
                    {applyMutation.isPending ? "Saving..." : "Save Opening"}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
