"use client";

import { useToastStore } from "@/stores/use-toast-store";

export function useAppToast() {
  const push = useToastStore((state) => state.push);

  return {
    success: (title: string, description?: string) =>
      push({ title, description, tone: "success" }),
    error: (title: string, description?: string) =>
      push({ title, description, tone: "error" }),
    info: (title: string, description?: string) =>
      push({ title, description, tone: "info" }),
  };
}
