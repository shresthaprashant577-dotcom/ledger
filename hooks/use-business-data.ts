"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  addBankTransaction,
  addPartyTransaction,
  addStockMovement,
  applyOpeningBalance,
  deleteCategory,
  getBankLedger,
  getDashboardSummary,
  getDailyOperations,
  getOpeningBalanceSnapshot,
  getPartyById,
  getPartyLedger,
  listAuditLogs,
  listBanks,
  listCategories,
  listNotifications,
  listParties,
  listProducts,
  listRecentParties,
  listStockMovements,
  listUsersRoles,
  markAllNotificationsRead,
  markNotificationRead,
  pinParty,
  saveCategory,
  saveParty,
  saveProduct,
  softDeleteParty,
  softDeleteProduct,
  voidPartyTransaction,
} from "@/lib/api/mock-db";
import { queryKeys } from "@/lib/api/query-keys";
import type { OpeningBalancePayload } from "@/lib/types";
import { useSessionStore } from "@/stores/use-session-store";

function useCurrentUser() {
  return useSessionStore((state) => state.user);
}

export function useDashboardQuery() {
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: getDashboardSummary,
  });
}

export function useProductsQuery(filters: {
  search: string;
  categoryId: string;
  stock: "all" | "low" | "out";
  sortBy: "name" | "quantity" | "updatedAt";
  page: number;
  pageSize: number;
}) {
  return useQuery({
    queryKey: queryKeys.products(filters),
    queryFn: () => listProducts(filters),
  });
}

export function useSaveProductMutation() {
  const user = useCurrentUser();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: Parameters<typeof saveProduct>[0]) => {
      if (!user) {
        throw new Error("No active session");
      }
      return saveProduct(payload, user);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
    },
  });
}

export function useDeleteProductMutation() {
  const user = useCurrentUser();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => {
      if (!user) {
        throw new Error("No active session");
      }
      return softDeleteProduct(id, user);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
    },
  });
}

export function useCategoriesQuery() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: listCategories,
  });
}

export function useSaveCategoryMutation() {
  const user = useCurrentUser();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: Parameters<typeof saveCategory>[0]) => {
      if (!user) {
        throw new Error("No active session");
      }
      return saveCategory(payload, user);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.categories });
    },
  });
}

export function useDeleteCategoryMutation() {
  const user = useCurrentUser();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => {
      if (!user) {
        throw new Error("No active session");
      }
      return deleteCategory(id, user);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.categories });
    },
  });
}

export function useStockMovementsQuery(filters: {
  productId: string;
  type: "all" | "in" | "out" | "adjustment";
  dateFrom?: string;
  dateTo?: string;
}) {
  return useQuery({
    queryKey: queryKeys.stock(filters),
    queryFn: () => listStockMovements(filters),
  });
}

export function useAddStockMovementMutation() {
  const queryClient = useQueryClient();
  const user = useCurrentUser();

  return useMutation({
    mutationFn: (payload: {
      productId: string;
      type: "in" | "out" | "adjustment";
      quantity: number;
      reason?: string;
    }) => {
      if (!user) {
        throw new Error("No active session");
      }
      return addStockMovement({ ...payload, createdBy: user.name });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stock"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    },
  });
}

export function usePartiesQuery(filters: {
  search: string;
  type: "all" | "customer" | "supplier" | "both";
  status: "all" | "active" | "inactive";
  pinnedOnly: boolean;
}) {
  return useQuery({
    queryKey: queryKeys.parties(filters),
    queryFn: () => listParties(filters),
  });
}

export function useRecentPartiesQuery() {
  return useQuery({
    queryKey: ["recent-parties"],
    queryFn: () => listRecentParties(5),
  });
}

export function usePartyQuery(partyId?: string) {
  return useQuery({
    queryKey: queryKeys.party(partyId ?? ""),
    queryFn: () => getPartyById(partyId ?? ""),
    enabled: Boolean(partyId),
  });
}

export function useSavePartyMutation() {
  const queryClient = useQueryClient();
  const user = useCurrentUser();

  return useMutation({
    mutationFn: (payload: Parameters<typeof saveParty>[0]) => {
      if (!user) {
        throw new Error("No active session");
      }
      return saveParty(payload, user);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["parties"] });
      queryClient.invalidateQueries({ queryKey: ["recent-parties"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
    },
  });
}

export function useDeletePartyMutation() {
  const queryClient = useQueryClient();
  const user = useCurrentUser();

  return useMutation({
    mutationFn: (id: string) => {
      if (!user) {
        throw new Error("No active session");
      }
      return softDeleteParty(id, user);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["parties"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
    },
  });
}

export function usePinPartyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => pinParty(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["parties"] });
      queryClient.invalidateQueries({ queryKey: ["recent-parties"] });
    },
  });
}

export function usePartyLedgerQuery(
  partyId: string,
  filters: {
    search: string;
    type: "all" | "credit" | "debit";
    dateFrom?: string;
    dateTo?: string;
  },
) {
  return useQuery({
    queryKey: queryKeys.ledger(partyId, filters),
    queryFn: () => getPartyLedger(partyId, filters),
    enabled: Boolean(partyId),
  });
}

export function useAddPartyTransactionMutation(partyId: string) {
  const user = useCurrentUser();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: {
      amount: number;
      type: "credit" | "debit";
      date: string;
      description?: string;
      remarks?: string;
      status?: "draft" | "posted";
    }) => {
      if (!user) {
        throw new Error("No active session");
      }

      return addPartyTransaction(
        {
          ...payload,
          partyId,
          createdBy: user.name,
        },
        user,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ledger", partyId] });
      queryClient.invalidateQueries({ queryKey: ["parties"] });
      queryClient.invalidateQueries({ queryKey: ["recent-parties"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    },
  });
}

export function useVoidPartyTransactionMutation(partyId: string) {
  const queryClient = useQueryClient();
  const user = useCurrentUser();

  return useMutation({
    mutationFn: (transactionId: string) => {
      if (!user) {
        throw new Error("No active session");
      }
      return voidPartyTransaction(partyId, transactionId, user);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ledger", partyId] });
      queryClient.invalidateQueries({ queryKey: ["parties"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
    },
  });
}

export function useBanksQuery() {
  return useQuery({
    queryKey: queryKeys.banks,
    queryFn: listBanks,
  });
}

export function useBankLedgerQuery(bankId?: string) {
  return useQuery({
    queryKey: queryKeys.bankLedger(bankId ?? ""),
    queryFn: () => getBankLedger(bankId ?? ""),
    enabled: Boolean(bankId),
  });
}

export function useAddBankTransactionMutation() {
  const queryClient = useQueryClient();
  const user = useCurrentUser();

  return useMutation({
    mutationFn: (payload: {
      bankId: string;
      type: "deposit" | "withdraw" | "cheque";
      amount: number;
      date: string;
      reference: string;
    }) => {
      if (!user) {
        throw new Error("No active session");
      }
      return addBankTransaction({ ...payload, createdBy: user.name }, user);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.bankLedger(variables.bankId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.banks });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    },
  });
}

export function useOpeningSnapshotQuery() {
  return useQuery({
    queryKey: queryKeys.opening,
    queryFn: getOpeningBalanceSnapshot,
  });
}

export function useApplyOpeningBalanceMutation() {
  const queryClient = useQueryClient();
  const user = useCurrentUser();

  return useMutation({
    mutationFn: (payload: OpeningBalancePayload) => {
      if (!user) {
        throw new Error("No active session");
      }
      return applyOpeningBalance(payload, user);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.opening });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["parties"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.banks });
    },
  });
}

export function useDailyOperationsQuery(date: string) {
  return useQuery({
    queryKey: queryKeys.daily(date),
    queryFn: () => getDailyOperations(date),
  });
}

export function useNotificationsQuery() {
  return useQuery({
    queryKey: queryKeys.notifications,
    queryFn: listNotifications,
  });
}

export function useMarkNotificationReadMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    },
  });
}

export function useMarkAllNotificationsReadMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => markAllNotificationsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    },
  });
}

export function useUsersRolesQuery() {
  return useQuery({
    queryKey: queryKeys.users,
    queryFn: listUsersRoles,
  });
}

export function useAuditLogsQuery() {
  return useQuery({
    queryKey: queryKeys.audit,
    queryFn: listAuditLogs,
  });
}
