"use client";

import { cn } from "@/lib/utils";

export function Drawer({
  open,
  title,
  onClose,
  side = "right",
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  side?: "right" | "left";
  children: React.ReactNode;
}) {
  return (
    <>
      {open ? (
        <div
          className="fixed inset-0 z-40 bg-slate-950/20"
          onClick={onClose}
          role="button"
          tabIndex={0}
        />
      ) : null}
      <aside
        className={cn(
          "fixed top-0 z-50 h-full w-full max-w-xl transform border-l border-slate-200 bg-white shadow-2xl transition-transform",
          side === "right" ? "right-0" : "left-0 border-l-0 border-r",
          open
            ? "translate-x-0"
            : side === "right"
              ? "translate-x-full"
              : "-translate-x-full",
        )}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          <button
            className="rounded-md px-2 py-1 text-sm text-slate-500 hover:bg-slate-100"
            onClick={onClose}
            type="button"
          >
            Close
          </button>
        </div>
        <div className="h-[calc(100%-57px)] overflow-auto p-5">{children}</div>
      </aside>
    </>
  );
}
