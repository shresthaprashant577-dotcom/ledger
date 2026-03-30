"use client";

import { cn } from "@/lib/utils";

export function Tabs({
  value,
  onChange,
  tabs,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  tabs: Array<{ value: string; label: string }>;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex rounded-lg border border-slate-200 bg-white p-1", className)}>
      {tabs.map((tab) => (
        <button
          key={tab.value}
          className={cn(
            "rounded-md px-3 py-1.5 text-sm font-medium",
            value === tab.value
              ? "bg-slate-900 text-white"
              : "text-slate-600 hover:bg-slate-100",
          )}
          onClick={() => onChange(tab.value)}
          type="button"
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
