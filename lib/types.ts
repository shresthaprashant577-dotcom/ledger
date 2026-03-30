export type UserRole = "super_admin" | "admin" | "accountant";

export type Permission =
  | "dashboard:view"
  | "products:view"
  | "products:manage"
  | "categories:view"
  | "categories:manage"
  | "stock:view"
  | "stock:manage"
  | "parties:view"
  | "parties:manage"
  | "ledger:view"
  | "ledger:manage"
  | "bank:view"
  | "bank:manage"
  | "opening:manage"
  | "daily:view"
  | "users:view"
  | "users:manage"
  | "notifications:view"
  | "audit:view";

export type PartyType = "customer" | "supplier" | "both";
export type LedgerType = "credit" | "debit";
export type LedgerStatus = "draft" | "posted" | "void";
export type StockMovementType = "in" | "out" | "adjustment";
export type BankTransactionType = "deposit" | "withdraw" | "cheque";
export type Priority = "low" | "medium" | "high";

export interface SessionUser {
  id: string;
  name: string;
  role: UserRole;
  permissions: Permission[];
}

export interface Category {
  id: string;
  name: string;
  status: "active" | "inactive";
  createdAt: string;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  categoryId: string;
  costPrice: number;
  sellingPrice: number;
  quantity: number;
  reorderLevel: number;
  unit: string;
  description: string;
  image?: string;
  status: "active" | "inactive";
  deleted?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  type: StockMovementType;
  quantity: number;
  reason?: string;
  createdAt: string;
  createdBy: string;
}

export interface Party {
  id: string;
  name: string;
  phone: string;
  type: PartyType;
  address: string;
  openingBalance: number;
  currentBalance: number;
  status: "active" | "inactive";
  remarks?: string;
  pinned?: boolean;
  lastActivityAt?: string;
  deleted?: boolean;
}

export interface LedgerTransaction {
  id: string;
  partyId: string;
  date: string;
  voucherNumber: string;
  description: string;
  amount: number;
  type: LedgerType;
  runningBalance: number;
  createdBy: string;
  status: LedgerStatus;
  remarks?: string;
}

export interface BankAccount {
  id: string;
  name: string;
  type: "current" | "savings";
  accountNumber: string;
  balance: number;
}

export interface BankTransaction {
  id: string;
  bankId: string;
  type: BankTransactionType;
  amount: number;
  date: string;
  reference: string;
  createdBy: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: "stock" | "accounting" | "bank" | "system";
  priority: Priority;
  read: boolean;
  link?: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  by: string;
  at: string;
}

export interface DashboardSummary {
  inventory: {
    totalProducts: number;
    lowStock: number;
    outOfStock: number;
  };
  accounting: {
    totalReceivable: number;
    totalPayable: number;
    todayCredit: number;
    todayDebit: number;
  };
  bank: {
    totalBankBalance: number;
  };
  daily: {
    todayTransactions: number;
    stockMovementToday: number;
  };
}

export interface DailyOperationsSummary {
  date: string;
  stockIn: number;
  stockOut: number;
  adjustments: number;
  receivable: number;
  payable: number;
  transactionCount: number;
}

export interface UsersRoleInfo {
  id: string;
  name: string;
  role: UserRole;
  status: "active" | "inactive";
}

export interface OpeningBalancePayload {
  stock: Array<{ productId: string; quantity: number }>;
  parties: Array<{ partyId: string; openingBalance: number }>;
  receivablePayable: { receivable: number; payable: number };
  banks: Array<{ bankId: string; amount: number }>;
}
