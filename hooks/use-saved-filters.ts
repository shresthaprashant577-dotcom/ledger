"use client";

import { useEffect, useRef } from "react";

import { useFilterStore } from "@/stores/use-filter-store";

export function useSavedFilters<T extends Record<string, string>>(
  moduleKey: string,
  values: T,
  apply: (filters: Partial<T>) => void,
) {
  const saved = useFilterStore((state) => state.saved[moduleKey]);
  const saveFilter = useFilterStore((state) => state.saveFilter);
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) {
      return;
    }

    if (saved) {
      apply(saved as Partial<T>);
    }

    initialized.current = true;
  }, [apply, saved]);

  useEffect(() => {
    if (!initialized.current) {
      return;
    }

    saveFilter(moduleKey, values);
  }, [moduleKey, saveFilter, values]);
}
