export const queryKeys = {
  dashboard: ["dashboard"] as const,
  products: (filters?: unknown) => ["products", filters] as const,
  categories: ["categories"] as const,
  stock: (filters?: unknown) => ["stock", filters] as const,
  parties: (filters?: unknown) => ["parties", filters] as const,
  party: (id: string) => ["party", id] as const,
  ledger: (partyId: string, filters?: unknown) =>
    ["ledger", partyId, filters] as const,
  banks: ["banks"] as const,
  bankLedger: (bankId: string) => ["bank-ledger", bankId] as const,
  opening: ["opening"] as const,
  daily: (date: string) => ["daily", date] as const,
  notifications: ["notifications"] as const,
  users: ["users"] as const,
  audit: ["audit"] as const,
};
