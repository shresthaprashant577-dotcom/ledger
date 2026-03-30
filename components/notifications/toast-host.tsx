"use client";

import { useEffect } from "react";

import { cn } from "@/lib/utils";
import { useToastStore } from "@/stores/use-toast-store";

export function ToastHost() {
  const toasts = useToastStore((state) => state.toasts);
  const remove = useToastStore((state) => state.remove);

  useEffect(() => {
    const ids = toasts.map((toast) =>
      window.setTimeout(() => remove(toast.id), 3200),
    );

    return () => {
      ids.forEach((id) => window.clearTimeout(id));
    };
  }, [remove, toasts]);

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-50 flex w-full max-w-sm flex-col gap-3 print:hidden">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            "pointer-events-auto rounded-xl border bg-white px-4 py-3 shadow-md",
            toast.tone === "success" && "border-emerald-300",
            toast.tone === "error" && "border-rose-300",
            toast.tone === "info" && "border-blue-300",
          )}
        >
          <p className="text-sm font-semibold text-slate-900">{toast.title}</p>
          {toast.description ? (
            <p className="mt-1 text-xs text-slate-600">{toast.description}</p>
          ) : null}
        </div>
      ))}
    </div>
  );
}
