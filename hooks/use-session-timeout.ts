"use client";

import { useEffect } from "react";

import { useSessionStore } from "@/stores/use-session-store";

export function useSessionTimeout() {
  const { user, expiresAt, logout, refreshSession } = useSessionStore();

  useEffect(() => {
    if (!user || !expiresAt) {
      return;
    }

    const timeout = window.setInterval(() => {
      if (Date.now() >= expiresAt) {
        logout();
      }
    }, 1000);

    const refresh = () => refreshSession();

    window.addEventListener("mousemove", refresh);
    window.addEventListener("keydown", refresh);

    return () => {
      window.clearInterval(timeout);
      window.removeEventListener("mousemove", refresh);
      window.removeEventListener("keydown", refresh);
    };
  }, [expiresAt, logout, refreshSession, user]);
}
