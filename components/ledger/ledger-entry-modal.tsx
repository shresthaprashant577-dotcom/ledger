"use client";

import { useState } from "react";

import { useAppToast } from "@/hooks/use-app-toast";
import { transactionSchema } from "@/lib/schemas/transaction";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export function LedgerEntryModal({
  open,
  onClose,
  onSubmit,
  defaultType,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    amount: number;
    type: "credit" | "debit";
    date: string;
    description: string;
    remarks: string;
  }) => Promise<void>;
  defaultType: "credit" | "debit";
}) {
  const toast = useAppToast();
  const [amount, setAmount] = useState("0");
  const [type, setType] = useState<"credit" | "debit">(defaultType);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState("");
  const [remarks, setRemarks] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    const parsed = transactionSchema.safeParse({
      amount: Number(amount),
      type,
      date,
      description,
      remarks,
    });

    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid transaction form");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        amount: Number(amount),
        type,
        date: new Date(date).toISOString(),
        description: description || `${type === "credit" ? "Credit" : "Debit"} entry`,
        remarks,
      });
      toast.success("Transaction saved");
      onClose();
      setAmount("0");
      setDescription("");
      setRemarks("");
    } catch (error) {
      toast.error("Could not save transaction", error instanceof Error ? error.message : "Unknown error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Fast Transaction Entry"
      description="Minimal input for daily accounting speed"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600">Type</label>
            <Select value={type} onChange={(event) => setType(event.target.value as "credit" | "debit") }>
              <option value="credit">Credit</option>
              <option value="debit">Debit</option>
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600">Amount</label>
            <Input type="number" min="0" value={amount} onChange={(event) => setAmount(event.target.value)} />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-slate-600">Date</label>
          <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-slate-600">Description</label>
          <Input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Invoice #, reference, note" />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-slate-600">Remarks</label>
          <Textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} placeholder="Optional remarks" />
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Saving..." : "Save Entry"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
