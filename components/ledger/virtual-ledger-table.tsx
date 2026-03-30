"use client";

import { useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { LedgerTransaction } from "@/lib/types";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

export function VirtualLedgerTable({
  rows,
  onVoid,
  canManage,
  onSelect,
}: {
  rows: LedgerTransaction[];
  onVoid: (transactionId: string) => void;
  canManage: boolean;
  onSelect?: (transaction: LedgerTransaction) => void;
}) {
  const parentRef = useRef<HTMLDivElement>(null);

  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 56,
    overscan: 8,
  });

  const virtualRows = virtualizer.getVirtualItems();

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="grid grid-cols-[120px_120px_1fr_120px_120px_130px_150px_100px] border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
        <span>Date</span>
        <span>Voucher</span>
        <span>Description</span>
        <span className="text-right">Credit</span>
        <span className="text-right">Debit</span>
        <span className="text-right">Balance</span>
        <span>Created By</span>
        <span>Status</span>
      </div>

      <div ref={parentRef} className="h-[480px] overflow-auto">
        <div
          style={{
            height: `${virtualizer.getTotalSize()}px`,
            position: "relative",
            width: "100%",
          }}
        >
          {virtualRows.map((virtualRow) => {
            const tx = rows[virtualRow.index];

            return (
              <div
                key={tx.id}
                className="grid grid-cols-[120px_120px_1fr_120px_120px_130px_150px_100px] items-center border-b border-slate-100 px-3 text-sm hover:bg-slate-50"
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: `${virtualRow.size}px`,
                  transform: `translateY(${virtualRow.start}px)`,
                }}
                role="button"
                tabIndex={0}
                onClick={() => onSelect?.(tx)}
              >
                <span>{formatDate(tx.date)}</span>
                <span className="font-medium text-slate-600">{tx.voucherNumber}</span>
                <div className="truncate pr-3">{tx.description}</div>
                <span
                  className={cn(
                    "text-right font-semibold",
                    tx.type === "credit" ? "text-rose-600" : "text-slate-300",
                  )}
                >
                  {tx.type === "credit" && tx.status !== "void"
                    ? formatCurrency(tx.amount)
                    : "-"}
                </span>
                <span
                  className={cn(
                    "text-right font-semibold",
                    tx.type === "debit" ? "text-emerald-600" : "text-slate-300",
                  )}
                >
                  {tx.type === "debit" && tx.status !== "void"
                    ? formatCurrency(tx.amount)
                    : "-"}
                </span>
                <span className="text-right font-semibold">
                  {formatCurrency(tx.runningBalance)}
                </span>
                <span>{tx.createdBy}</span>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      tx.status === "posted"
                        ? "success"
                        : tx.status === "draft"
                          ? "warning"
                          : "danger"
                    }
                  >
                    {tx.status}
                  </Badge>
                  {canManage && tx.status !== "void" ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(event) => {
                        event.stopPropagation();
                        onVoid(tx.id);
                      }}
                    >
                      Void
                    </Button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}


