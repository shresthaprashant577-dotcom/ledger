"use client";

import { useMemo, useState } from "react";

import {
  useAddBankTransactionMutation,
  useAddPartyTransactionMutation,
  useAddStockMovementMutation,
  useBanksQuery,
  usePartiesQuery,
  useProductsQuery,
  useSavePartyMutation,
} from "@/hooks/use-business-data";
import { useAppToast } from "@/hooks/use-app-toast";
import { useShellStore } from "@/stores/use-shell-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";

export function QuickActionsModal() {
  const quickAction = useShellStore((state) => state.quickAction);
  const quickActionPayload = useShellStore((state) => state.quickActionPayload);
  const close = useShellStore((state) => state.closeQuickAction);
  const toast = useAppToast();

  const [partyName, setPartyName] = useState("");
  const [partyPhone, setPartyPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("");
  const [targetId, setTargetId] = useState("");

  const partiesQuery = usePartiesQuery({
    search: "",
    type: "all",
    status: "all",
    pinnedOnly: false,
  });
  const banksQuery = useBanksQuery();
  const productsQuery = useProductsQuery({
    search: "",
    categoryId: "all",
    stock: "all",
    sortBy: "updatedAt",
    page: 1,
    pageSize: 100,
  });

  const defaultPartyId = useMemo(
    () => partiesQuery.data?.[0]?.id ?? "",
    [partiesQuery.data],
  );

  const seededType =
    quickAction === "transaction"
      ? quickActionPayload?.type ?? "credit"
      : quickAction === "stock"
        ? quickActionPayload?.type ?? "in"
        : quickAction === "deposit"
          ? "deposit"
          : "credit";
  const effectiveTargetId = targetId || quickActionPayload?.targetId || "";
  const effectiveAmount = amount || String(quickActionPayload?.amount ?? 0);
  const effectiveType = type || seededType;

  const partyTxnMutation = useAddPartyTransactionMutation(effectiveTargetId || defaultPartyId);
  const stockMutation = useAddStockMovementMutation();
  const bankMutation = useAddBankTransactionMutation();
  const createPartyMutation = useSavePartyMutation();

  const open = Boolean(quickAction);
  const title =
    quickAction === "party"
      ? "Quick Add Party"
      : quickAction === "transaction"
        ? "Quick Add Transaction"
        : quickAction === "stock"
          ? "Quick Stock Entry"
          : quickAction === "deposit"
            ? "Quick Deposit"
            : "Quick Action";

  function resetLocalState() {
    setPartyName("");
    setPartyPhone("");
    setAmount("");
    setTargetId("");
    setType("");
  }

  function closeWithReset() {
    resetLocalState();
    close();
  }

  const submit = async () => {
    try {
      if (quickAction === "party") {
        await createPartyMutation.mutateAsync({
          name: partyName,
          phone: partyPhone,
          type: "customer",
          address: "Kathmandu",
          openingBalance: 0,
          status: "active",
          remarks: "Quick created",
        });
        toast.success("Party created");
      }

      if (quickAction === "transaction") {
        const pid = effectiveTargetId || defaultPartyId;
        if (!pid) {
          toast.error("Please select party");
          return;
        }
        if (Number(effectiveAmount) <= 0) {
          toast.error("Enter valid amount");
          return;
        }
        await partyTxnMutation.mutateAsync({
          amount: Number(effectiveAmount),
          type: effectiveType as "credit" | "debit",
          date: new Date().toISOString(),
          description: "Quick entry",
          remarks: "Quick action",
          status: "posted",
        });
        toast.success("Transaction added");
      }

      if (quickAction === "stock") {
        if (!effectiveTargetId) {
          toast.error("Please select product");
          return;
        }
        if (Number(effectiveAmount) <= 0) {
          toast.error("Enter valid quantity");
          return;
        }
        await stockMutation.mutateAsync({
          productId: effectiveTargetId,
          quantity: Number(effectiveAmount),
          reason: "Quick stock",
          type: effectiveType as "in" | "out" | "adjustment",
        });
        toast.success("Stock updated");
      }

      if (quickAction === "deposit") {
        if (!effectiveTargetId) {
          toast.error("Please select bank");
          return;
        }
        if (Number(effectiveAmount) <= 0) {
          toast.error("Enter valid amount");
          return;
        }
        await bankMutation.mutateAsync({
          bankId: effectiveTargetId,
          amount: Number(effectiveAmount),
          date: new Date().toISOString(),
          reference: "Quick deposit",
          type: "deposit",
        });
        toast.success("Deposit recorded");
      }

      closeWithReset();
    } catch (error) {
      toast.error(
        "Action failed",
        error instanceof Error ? error.message : "Unknown error",
      );
    }
  };

  return (
    <Modal
      open={open}
      onClose={closeWithReset}
      title={title}
      description="Fast daily entry for operational flow"
    >
      <div className="space-y-4">
        {quickAction === "party" ? (
          <>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-600">Party name</label>
              <Input
                value={partyName}
                onChange={(event) => setPartyName(event.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-600">Phone</label>
              <Input
                value={partyPhone}
                onChange={(event) => setPartyPhone(event.target.value)}
              />
            </div>
          </>
        ) : null}

        {quickAction === "transaction" ? (
          <>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-600">Party</label>
              <Select
                value={effectiveTargetId}
                onChange={(event) => setTargetId(event.target.value)}
              >
                <option value="">Select party</option>
                {(partiesQuery.data ?? []).map((party) => (
                  <option key={party.id} value={party.id}>
                    {party.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">Type</label>
                <Select value={effectiveType} onChange={(event) => setType(event.target.value)}>
                  <option value="credit">Credit</option>
                  <option value="debit">Debit</option>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">Amount (NPR)</label>
                <Input
                  type="number"
                  value={effectiveAmount}
                  onChange={(event) => setAmount(event.target.value)}
                />
              </div>
            </div>
          </>
        ) : null}

        {quickAction === "stock" ? (
          <>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-600">Product</label>
              <Select
                value={effectiveTargetId}
                onChange={(event) => setTargetId(event.target.value)}
              >
                <option value="">Select product</option>
                {(productsQuery.data?.items ?? []).map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">Type</label>
                <Select value={effectiveType} onChange={(event) => setType(event.target.value)}>
                  <option value="in">Stock In</option>
                  <option value="out">Stock Out</option>
                  <option value="adjustment">Adjustment</option>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">Quantity</label>
                <Input
                  type="number"
                  value={effectiveAmount}
                  onChange={(event) => setAmount(event.target.value)}
                />
              </div>
            </div>
          </>
        ) : null}

        {quickAction === "deposit" ? (
          <>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-600">Bank</label>
              <Select
                value={effectiveTargetId}
                onChange={(event) => setTargetId(event.target.value)}
              >
                <option value="">Select bank</option>
                {(banksQuery.data ?? []).map((bank) => (
                  <option key={bank.id} value={bank.id}>
                    {bank.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-600">Amount (NPR)</label>
              <Input
                type="number"
                value={effectiveAmount}
                onChange={(event) => setAmount(event.target.value)}
              />
            </div>
            <div className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs text-blue-700">
              <Badge variant="info" className="mr-2">Tip</Badge>
              Quick deposit will post immediately in bank ledger.
            </div>
          </>
        ) : null}

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={closeWithReset}>
            Cancel
          </Button>
          <Button onClick={submit}>Save</Button>
        </div>
      </div>
    </Modal>
  );
}