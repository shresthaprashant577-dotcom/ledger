"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, LogOut, Search, Sidebar, Zap } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useBanksQuery,
  useNotificationsQuery,
  usePartiesQuery,
  useProductsQuery,
} from "@/hooks/use-business-data";
import { formatCurrency } from "@/lib/utils";
import { useShellStore } from "@/stores/use-shell-store";
import { useSessionStore } from "@/stores/use-session-store";

export function Topbar() {
  const router = useRouter();
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const toggleSidebar = useShellStore((state) => state.toggleSidebar);
  const setNotificationPanelOpen = useShellStore(
    (state) => state.setNotificationPanelOpen,
  );
  const logout = useSessionStore((state) => state.logout);
  const openQuickAction = useShellStore((state) => state.openQuickAction);
  const globalSearchOpen = useShellStore((state) => state.globalSearchOpen);
  const setGlobalSearchOpen = useShellStore((state) => state.setGlobalSearchOpen);
  const globalSearchText = useShellStore((state) => state.globalSearchText);
  const setGlobalSearchText = useShellStore((state) => state.setGlobalSearchText);

  const notificationsQuery = useNotificationsQuery();

  const partiesQuery = usePartiesQuery({
    search: globalSearchText,
    pinnedOnly: false,
    status: "all",
    type: "all",
  });
  const productsQuery = useProductsQuery({
    search: globalSearchText,
    categoryId: "all",
    stock: "all",
    sortBy: "updatedAt",
    page: 1,
    pageSize: 5,
  });
  const banksQuery = useBanksQuery();

  const unreadCount = (notificationsQuery.data ?? []).filter(
    (item) => !item.read,
  ).length;


  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!searchContainerRef.current) {
        return;
      }

      if (!searchContainerRef.current.contains(event.target as Node)) {
        setGlobalSearchOpen(false);
      }
    };

    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setGlobalSearchOpen(false);
      }
    };

    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onEscape);

    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onEscape);
    };
  }, [setGlobalSearchOpen]);
  const bankMatches = useMemo(() => {
    const key = globalSearchText.trim().toLowerCase();
    if (!key) {
      return [];
    }

    return (banksQuery.data ?? [])
      .filter((bank) =>
        [bank.name, bank.accountNumber, bank.type]
          .join(" ")
          .toLowerCase()
          .includes(key),
      )
      .slice(0, 4);
  }, [banksQuery.data, globalSearchText]);

  const hasGlobalResults =
    (partiesQuery.data?.length ?? 0) > 0 ||
    (productsQuery.data?.items.length ?? 0) > 0 ||
    bankMatches.length > 0;

  const closeSearchAndGo = (href: string) => {
    setGlobalSearchOpen(false);
    setGlobalSearchText("");
    router.push(href);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur print:hidden">
      <div className="flex h-16 items-center justify-between gap-3 px-5">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={toggleSidebar}>
            <Sidebar className="h-4 w-4" />
          </Button>
          <div className="relative hidden w-[30rem] md:block" ref={searchContainerRef}>
            <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              className="pl-8"
              placeholder="Global search: party, product, bank"
              value={globalSearchText}
              onFocus={() => setGlobalSearchOpen(true)}
              onChange={(event) => {
                setGlobalSearchText(event.target.value);
                setGlobalSearchOpen(true);
              }}
            />
            {globalSearchOpen && globalSearchText.trim().length > 0 ? (
              <div className="absolute top-11 z-40 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
                {!hasGlobalResults ? (
                  <div className="px-3 py-4 text-sm text-slate-500">
                    No results found. Try a party name, SKU, or bank.
                  </div>
                ) : (
                  <div className="max-h-[26rem] overflow-auto">
                    {(partiesQuery.data ?? []).slice(0, 5).length > 0 ? (
                      <SearchSection title="Parties">
                        {(partiesQuery.data ?? []).slice(0, 5).map((party) => (
                          <button
                            key={party.id}
                            type="button"
                            className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-slate-50"
                            onClick={() => closeSearchAndGo(`/ledger/${party.id}`)}
                          >
                            <span>{party.name}</span>
                            <Badge variant="info" className="text-[10px]">
                              {formatCurrency(party.currentBalance)}
                            </Badge>
                          </button>
                        ))}
                      </SearchSection>
                    ) : null}

                    {(productsQuery.data?.items ?? []).length > 0 ? (
                      <SearchSection title="Products">
                        {(productsQuery.data?.items ?? []).map((product) => (
                          <button
                            key={product.id}
                            type="button"
                            className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-slate-50"
                            onClick={() => closeSearchAndGo("/products")}
                          >
                            <span>{product.name}</span>
                            <span className="text-xs text-slate-500">{product.sku}</span>
                          </button>
                        ))}
                      </SearchSection>
                    ) : null}

                    {bankMatches.length > 0 ? (
                      <SearchSection title="Banks">
                        {bankMatches.map((bank) => (
                          <button
                            key={bank.id}
                            type="button"
                            className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-slate-50"
                            onClick={() => closeSearchAndGo(`/bank/${bank.id}`)}
                          >
                            <span>{bank.name}</span>
                            <span className="text-xs text-slate-500">{bank.accountNumber}</span>
                          </button>
                        ))}
                      </SearchSection>
                    ) : null}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => openQuickAction("transaction")}>
            <Zap className="mr-1 h-3.5 w-3.5" />
            Quick Entry
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setNotificationPanelOpen(true)}
            className="relative"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 ? (
              <span className="absolute right-1 top-1 rounded-full bg-rose-600 px-1.5 text-[10px] text-white">
                {unreadCount}
              </span>
            ) : null}
          </Button>
          <Button variant="ghost" size="icon" onClick={logout}>
            <LogOut className="h-4 w-4" />
          </Button>
          <Link href="/dashboard" className="hidden text-xs text-slate-500 md:inline">
            Home
          </Link>
        </div>
      </div>
    </header>
  );
}

function SearchSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="border-b border-slate-100 last:border-b-0">
      <p className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        {title}
      </p>
      {children}
    </div>
  );
}

