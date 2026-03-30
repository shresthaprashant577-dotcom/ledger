"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type FilterState = {
  saved: Record<string, Record<string, string>>;
  selectedPartyId: string | null;
  historyMode: "daily" | "full";
  saveFilter: (module: string, filters: Record<string, string>) => void;
  setSelectedPartyId: (partyId: string | null) => void;
  setHistoryMode: (mode: "daily" | "full") => void;
};

export const useFilterStore = create<FilterState>()(
  persist(
    (set) => ({
      saved: {},
      selectedPartyId: null,
      historyMode: "daily",
      saveFilter: (module, filters) =>
        set((state) => ({
          saved: { ...state.saved, [module]: filters },
        })),
      setSelectedPartyId: (selectedPartyId) => set({ selectedPartyId }),
      setHistoryMode: (historyMode) => set({ historyMode }),
    }),
    {
      name: "ledger-filters",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        saved: state.saved,
        selectedPartyId: state.selectedPartyId,
        historyMode: state.historyMode,
      }),
    },
  ),
);
