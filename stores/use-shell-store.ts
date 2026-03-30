"use client";

import { create } from "zustand";

type QuickActionType = "party" | "transaction" | "stock" | "deposit" | null;

export type QuickActionPayload = {
  targetId?: string;
  amount?: number;
  type?: string;
};

type ShellState = {
  sidebarCollapsed: boolean;
  globalSearchOpen: boolean;
  globalSearchText: string;
  notificationPanelOpen: boolean;
  quickAction: QuickActionType;
  quickActionPayload: QuickActionPayload | null;
  toggleSidebar: () => void;
  setGlobalSearchOpen: (open: boolean) => void;
  setGlobalSearchText: (value: string) => void;
  setNotificationPanelOpen: (open: boolean) => void;
  openQuickAction: (
    type: Exclude<QuickActionType, null>,
    payload?: QuickActionPayload,
  ) => void;
  closeQuickAction: () => void;
};

export const useShellStore = create<ShellState>((set) => ({
  sidebarCollapsed: false,
  globalSearchOpen: false,
  globalSearchText: "",
  notificationPanelOpen: false,
  quickAction: null,
  quickActionPayload: null,
  toggleSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setGlobalSearchOpen: (globalSearchOpen) => set({ globalSearchOpen }),
  setGlobalSearchText: (globalSearchText) => set({ globalSearchText }),
  setNotificationPanelOpen: (notificationPanelOpen) =>
    set({ notificationPanelOpen }),
  openQuickAction: (quickAction, payload) =>
    set({ quickAction, quickActionPayload: payload ?? null }),
  closeQuickAction: () =>
    set({ quickAction: null, quickActionPayload: null, globalSearchOpen: false }),
}));
