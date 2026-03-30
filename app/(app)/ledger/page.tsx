"use client";

import Link from "next/link";
import { useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { usePartiesQuery } from "@/hooks/use-business-data";
import { useDebounce } from "@/hooks/use-debounce";
import { useFilterStore } from "@/stores/use-filter-store";
import { formatCurrency } from "@/lib/utils";

export default function LedgerLandingPage() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const setSelectedPartyId = useFilterStore((state) => state.setSelectedPartyId);

  const partiesQuery = usePartiesQuery({
    search: debouncedSearch,
    type: "all",
    status: "all",
    pinnedOnly: false,
  });

  const rows = partiesQuery.data ?? [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Party Ledger"
        description="Open a party to view running balance, vouchers, and fast credit/debit entry"
        right={<Badge variant="neutral">Focus: daily khata workflow</Badge>}
      />

      <Card>
        <CardContent className="pt-5">
          <Input
            placeholder="Find party by name, phone, or address"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </CardContent>
      </Card>

      {partiesQuery.isLoading ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          title="No parties available"
          description="Create a party first, then open ledger details."
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((party) => (
            <Link
              key={party.id}
              href={`/ledger/${party.id}`}
              onClick={() => setSelectedPartyId(party.id)}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow"
            >
              <div className="flex items-center justify-between">
                <p className="font-semibold text-slate-900">{party.name}</p>
                {party.pinned ? <Badge variant="info">Pinned</Badge> : null}
              </div>
              <p className="mt-1 text-xs text-slate-500">{party.phone}</p>
              <p className="mt-3 text-sm text-slate-600">
                Current balance:
                <span className="ml-1 font-semibold text-slate-900">
                  {formatCurrency(party.currentBalance)}
                </span>
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
