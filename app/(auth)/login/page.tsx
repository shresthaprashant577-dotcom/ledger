"use client";

import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { UserRole } from "@/lib/types";
import { useSessionStore } from "@/stores/use-session-store";

const roles: Array<{ role: UserRole; title: string; note: string }> = [
  {
    role: "super_admin",
    title: "Super Admin",
    note: "Full access across all modules and permissions.",
  },
  {
    role: "admin",
    title: "Admin",
    note: "Operational control with limited user management.",
  },
  {
    role: "accountant",
    title: "Accountant",
    note: "Ledger, parties, bank, and daily operations focus.",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const loginAs = useSessionStore((state) => state.loginAs);

  function signIn(role: UserRole) {
    loginAs(role);
    router.push("/dashboard");
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-4xl items-center px-4 py-10">
      <div className="w-full space-y-6">
        <div className="text-center">
          <h1 className="text-3xl font-semibold text-slate-900">Ledger ERP Login</h1>
          <p className="mt-2 text-sm text-slate-500">
            Select a role to simulate authentication and permission-based UI.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {roles.map((item) => (
            <Card key={item.role}>
              <CardHeader>
                <CardTitle>{item.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-500">{item.note}</p>
                <Button className="mt-4 w-full" onClick={() => signIn(item.role)}>
                  Continue as {item.title}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
