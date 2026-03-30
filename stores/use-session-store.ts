"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { buildUser } from "@/lib/auth/access";
import type { SessionUser, UserRole } from "@/lib/types";

type SessionState = {
  user: SessionUser | null;
  expiresAt: number | null;
  loginAs: (role: UserRole) => void;
  logout: () => void;
  refreshSession: () => void;
};

const SESSION_WINDOW_MS = 1000 * 60 * 30;

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      user: null,
      expiresAt: null,
      loginAs: (role) => {
        const expiresAt = Date.now() + SESSION_WINDOW_MS;
        set({ user: buildUser(role), expiresAt });
      },
      logout: () => {
        set({ user: null, expiresAt: null });
      },
      refreshSession: () => {
        set((state) => {
          if (!state.user) {
            return state;
          }
          return { ...state, expiresAt: Date.now() + SESSION_WINDOW_MS };
        });
      },
    }),
    {
      name: "ledger-session",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        expiresAt: state.expiresAt,
      }),
    },
  ),
);
