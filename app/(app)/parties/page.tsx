"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";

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
import { Textarea } from "@/components/ui/textarea";
import { useAppToast } from "@/hooks/use-app-toast";
import {
  useDeletePartyMutation,
  usePartiesQuery,
  usePinPartyMutation,
  useSavePartyMutation,
} from "@/hooks/use-business-data";
import { useDebounce } from "@/hooks/use-debounce";
import { useSavedFilters } from "@/hooks/use-saved-filters";
import { partySchema } from "@/lib/schemas/party";
import type { Party } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { useShellStore } from "@/stores/use-shell-store";

type PartyForm = {
  name: string;
  phone: string;
  type: "customer" | "supplier" | "both";
  address: string;
  openingBalance: number;
  status: "active" | "inactive";
  remarks: string;
};

const initialForm: PartyForm = {
  name: "",
  phone: "",
  type: "customer",
  address: "",
  openingBalance: 0,
  status: "active",
  remarks: "",
};

export default function PartiesPage() {
  const toast = useAppToast();
  const openQuickAction = useShellStore((state) => state.openQuickAction);

  const [search, setSearch] = useState("");
  const [type, setType] = useState<"all" | "customer" | "supplier" | "both">("all");
  const [status, setStatus] = useState<"all" | "active" | "inactive">("all");
  const [pinnedOnly, setPinnedOnly] = useState(false);

  const [open, setOpen] = useState(false);
  const [activeParty, setActiveParty] = useState<Party | null>(null);
  const [form, setForm] = useState<PartyForm>(initialForm);

  const applySaved = useCallback((filters: Partial<Record<string, string>>) => {
    if (filters.search !== undefined) setSearch(filters.search);
    if (
      filters.type === "all" ||
      filters.type === "customer" ||
      filters.type === "supplier" ||
      filters.type === "both"
    ) {
      setType(filters.type);
    }
    if (filters.status === "all" || filters.status === "active" || filters.status === "inactive") {
      setStatus(filters.status);
    }
    if (filters.pinnedOnly !== undefined) setPinnedOnly(filters.pinnedOnly === "true");
  }, []);

  useSavedFilters(
    "parties",
    { search, type, status, pinnedOnly: String(pinnedOnly) },
    applySaved,
  );

  const debouncedSearch = useDebounce(search, 300);

  const partiesQuery = usePartiesQuery({
    search: debouncedSearch,
    type,
    status,
    pinnedOnly,
  });

  const saveMutation = useSavePartyMutation();
  const deleteMutation = useDeletePartyMutation();
  const pinMutation = usePinPartyMutation();

  const rows = useMemo(() => partiesQuery.data ?? [], [partiesQuery.data]);

  const summary = useMemo(
    () =>
      rows.reduce(
        (acc, row) => {
          if (row.currentBalance >= 0) {
            acc.receivable += row.currentBalance;
          } else {
            acc.payable += Math.abs(row.currentBalance);
          }
          return acc;
        },
        { receivable: 0, payable: 0 },
      ),
    [rows],
  );

  function openCreate() {
    setActiveParty(null);
    setForm(initialForm);
    setOpen(true);
  }

  function openEdit(party: Party) {
    setActiveParty(party);
    setForm({
      name: party.name,
      phone: party.phone,
      type: party.type,
      address: party.address,
      openingBalance: party.openingBalance,
      status: party.status,
      remarks: party.remarks ?? "",
    });
    setOpen(true);
  }

  async function submit() {
    const parsed = partySchema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid party details");
      return;
    }

    try {
      await saveMutation.mutateAsync({
        id: activeParty?.id,
        ...parsed.data,
      });
      toast.success(activeParty ? "Party updated" : "Party created");
      setOpen(false);
    } catch (error) {
      toast.error("Save failed", error instanceof Error ? error.message : "Unknown error");
    }
  }

  async function removeParty(party: Party) {
    if (!window.confirm(`Soft delete ${party.name}?`)) {
      return;
    }

    try {
      await deleteMutation.mutateAsync(party.id);
      toast.success("Party soft deleted");
    } catch (error) {
      toast.error("Delete failed", error instanceof Error ? error.message : "Unknown error");
    }
  }

  async function pin(partyId: string) {
    try {
      await pinMutation.mutateAsync(partyId);
    } catch {
      toast.error("Could not update pin");
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Parties"
        description="Customers and suppliers with opening balances, pinning, and quick ledger access"
        action={openCreate}
        actionLabel="Add Party"
        right={<Badge variant="neutral">Saved filters enabled</Badge>}
      />

      <Card>
        <CardContent className="grid gap-3 pt-5 md:grid-cols-5">
          <Input
            value={search}
            placeholder="Search name, phone, address"
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select
            value={type}
            onChange={(event) => setType(event.target.value as "all" | "customer" | "supplier" | "both")}
          >
            <option value="all">All types</option>
            <option value="customer">Customer</option>
            <option value="supplier">Supplier</option>
            <option value="both">Both</option>
          </Select>
          <Select
            value={status}
            onChange={(event) => setStatus(event.target.value as "all" | "active" | "inactive")}
          >
            <option value="all">All status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
          <Button
            variant={pinnedOnly ? "default" : "outline"}
            onClick={() => setPinnedOnly((value) => !value)}
          >
            {pinnedOnly ? "Showing pinned" : "Pinned only"}
          </Button>
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
            <p className="text-xs text-slate-500">Receivable / Payable</p>
            <p className="font-semibold text-slate-900">
              {formatCurrency(summary.receivable)} / {formatCurrency(summary.payable)}
            </p>
          </div>
        </CardContent>
      </Card>

      {partiesQuery.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-11 w-full rounded-lg" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          title="No parties found"
          description="Add party profiles for ledger and transactions."
          actionLabel="Create Party"
          onAction={openCreate}
        />
      ) : (
        <Card>
          <CardContent className="pt-5">
            <Table>
              <thead>
                <tr>
                  <TableHead>Party</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead className="text-right">Opening</TableHead>
                  <TableHead className="text-right">Current</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </tr>
              </thead>
              <tbody>
                {rows.map((party) => (
                  <tr key={party.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium text-slate-800">{party.name}</p>
                        <p className="text-xs text-slate-500">{party.address}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="info">{party.type}</Badge>
                    </TableCell>
                    <TableCell>{party.phone}</TableCell>
                    <TableCell className="text-right">{formatCurrency(party.openingBalance)}</TableCell>
                    <TableCell className="text-right">
                      <span className={party.currentBalance >= 0 ? "text-slate-900" : "text-rose-600"}>
                        {formatCurrency(party.currentBalance)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={party.status === "active" ? "success" : "warning"}>
                        {party.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => pin(party.id)}>
                          {party.pinned ? "Unpin" : "Pin"}
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => openEdit(party)}>
                          Edit
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => openQuickAction("transaction", { targetId: party.id, type: "credit" })}>
                          + Credit
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => removeParty(party)}>
                          Delete
                        </Button>
                        <Link href={`/ledger/${party.id}`} className="inline-flex h-8 items-center rounded-md border border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50">
                          Ledger
                        </Link>
                      </div>
                    </TableCell>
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
        title={activeParty ? "Edit Party" : "Add Party"}
        description="Opening balance and contact setup"
      >
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Name">
            <Input value={form.name} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} />
          </Field>
          <Field label="Phone">
            <Input value={form.phone} onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))} />
          </Field>
          <Field label="Type">
            <Select
              value={form.type}
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  type: event.target.value as "customer" | "supplier" | "both",
                }))
              }
            >
              <option value="customer">Customer</option>
              <option value="supplier">Supplier</option>
              <option value="both">Both</option>
            </Select>
          </Field>
          <Field label="Status">
            <Select
              value={form.status}
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  status: event.target.value as "active" | "inactive",
                }))
              }
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </Select>
          </Field>
          <Field label="Address" className="md:col-span-2">
            <Input value={form.address} onChange={(event) => setForm((prev) => ({ ...prev, address: event.target.value }))} />
          </Field>
          <Field label="Opening Balance (NPR)">
            <Input
              type="number"
              value={form.openingBalance}
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  openingBalance: Number(event.target.value),
                }))
              }
            />
          </Field>
          <Field label="Remarks" className="md:col-span-2">
            <Textarea
              value={form.remarks}
              onChange={(event) => setForm((prev) => ({ ...prev, remarks: event.target.value }))}
            />
          </Field>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={submit}>{activeParty ? "Save" : "Create"}</Button>
        </div>
      </Modal>
    </div>
  );
}

function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="mb-1 block text-xs font-medium text-slate-600">{label}</label>
      {children}
    </div>
  );
}

