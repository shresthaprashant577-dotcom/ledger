"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button";
import { canAccessRoute } from "@/lib/auth/access";
import { cn } from "@/lib/utils";
import { useSessionTimeout } from "@/hooks/use-session-timeout";
import { useSessionStore } from "@/stores/use-session-store";

export function ProtectedShell({ children }: { children: React.ReactNode }) {
  const user = useSessionStore((state) => state.user);
  const pathname = usePathname();
  const router = useRouter();

  useSessionTimeout();

  useEffect(() => {
    if (!user) {
      router.replace("/login");
    }
  }, [router, user]);

  if (!user) {
    return null;
  }

  if (!canAccessRoute(user, pathname)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-semibold text-slate-900">You do not have access</h1>
          <p className="mt-2 text-sm text-slate-500">
            Your role does not include the permissions required for this page.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <Link href="/dashboard" className={cn(buttonVariants({ variant: "outline" }))}>
              Go Dashboard
            </Link>
            <Button onClick={() => router.back()}>Back</Button>
          </div>
        </div>
      </div>
    );
  }

  return <AppShell>{children}</AppShell>;
}
