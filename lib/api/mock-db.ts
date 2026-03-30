import type {
  AuditLog,
  BankAccount,
  BankTransaction,
  BankTransactionType,
  Category,
  DailyOperationsSummary,
  DashboardSummary,
  LedgerTransaction,
  LedgerType,
  NotificationItem,
  OpeningBalancePayload,
  Party,
  Product,
  SessionUser,
  StockMovement,
  StockMovementType,
  UsersRoleInfo,
} from "@/lib/types";
import { formatDate, uid } from "@/lib/utils";
import { realtimeSocket } from "@/lib/realtime/mock-socket";

const today = new Date();
const toIso = (d: Date) => d.toISOString();
const minusDays = (days: number) => toIso(new Date(today.getTime() - days * 86400000));

let voucherCounter = 18;

const categories: Category[] = [
  { id: "cat_1", name: "Electronics", status: "active", createdAt: minusDays(80) },
  { id: "cat_2", name: "Groceries", status: "active", createdAt: minusDays(70) },
  { id: "cat_3", name: "Stationery", status: "active", createdAt: minusDays(60) },
];

const products: Product[] = [
  {
    id: "prd_1",
    name: "Thermal Printer",
    sku: "TP-001",
    categoryId: "cat_1",
    costPrice: 210,
    sellingPrice: 295,
    quantity: 5,
    reorderLevel: 4,
    unit: "pcs",
    description: "Invoice thermal printer",
    status: "active",
    createdAt: minusDays(70),
    updatedAt: minusDays(2),
  },
  {
    id: "prd_2",
    name: "Barcode Scanner",
    sku: "BS-040",
    categoryId: "cat_1",
    costPrice: 65,
    sellingPrice: 90,
    quantity: 2,
    reorderLevel: 3,
    unit: "pcs",
    description: "Handheld scanner",
    status: "active",
    createdAt: minusDays(65),
    updatedAt: minusDays(1),
  },
  {
    id: "prd_3",
    name: "A4 Paper Bundle",
    sku: "ST-101",
    categoryId: "cat_3",
    costPrice: 3,
    sellingPrice: 4.2,
    quantity: 55,
    reorderLevel: 20,
    unit: "bundle",
    description: "500-sheet bundle",
    status: "active",
    createdAt: minusDays(55),
    updatedAt: minusDays(1),
  },
  {
    id: "prd_4",
    name: "Rice Bag 25kg",
    sku: "GR-223",
    categoryId: "cat_2",
    costPrice: 18,
    sellingPrice: 21,
    quantity: 0,
    reorderLevel: 6,
    unit: "bag",
    description: "Premium rice",
    status: "active",
    createdAt: minusDays(35),
    updatedAt: minusDays(3),
  },
];

const parties: Party[] = [
  {
    id: "pty_1",
    name: "Everest Traders",
    phone: "+977-9811111111",
    type: "customer",
    address: "Kathmandu",
    openingBalance: 3200,
    currentBalance: 4100,
    status: "active",
    remarks: "Regular wholesale customer",
    pinned: true,
    lastActivityAt: minusDays(0),
  },
  {
    id: "pty_2",
    name: "Himal Suppliers",
    phone: "+977-9822222222",
    type: "supplier",
    address: "Pokhara",
    openingBalance: -1900,
    currentBalance: -1420,
    status: "active",
    remarks: "Paper and packaging",
    pinned: true,
    lastActivityAt: minusDays(1),
  },
  {
    id: "pty_3",
    name: "City Mart",
    phone: "+977-9801231231",
    type: "both",
    address: "Lalitpur",
    openingBalance: 0,
    currentBalance: 780,
    status: "active",
    remarks: "Retail chain",
    lastActivityAt: minusDays(2),
  },
  {
    id: "pty_4",
    name: "Maya Stores",
    phone: "+977-9804324321",
    type: "customer",
    address: "Bhaktapur",
    openingBalance: 450,
    currentBalance: 0,
    status: "inactive",
    remarks: "Seasonal",
    lastActivityAt: minusDays(14),
  },
];

const partyTransactions: LedgerTransaction[] = [
  {
    id: "txn_1",
    partyId: "pty_1",
    date: minusDays(7),
    voucherNumber: "VCH-00011",
    description: "Invoice #A112",
    amount: 650,
    type: "credit",
    runningBalance: 0,
    createdBy: "Office Admin",
    status: "posted",
    remarks: "Due in 10 days",
  },
  {
    id: "txn_2",
    partyId: "pty_1",
    date: minusDays(4),
    voucherNumber: "VCH-00012",
    description: "Partial payment",
    amount: 300,
    type: "debit",
    runningBalance: 0,
    createdBy: "Lead Accountant",
    status: "posted",
    remarks: "Online transfer",
  },
  {
    id: "txn_3",
    partyId: "pty_1",
    date: minusDays(0),
    voucherNumber: "VCH-00013",
    description: "Invoice #A118",
    amount: 550,
    type: "credit",
    runningBalance: 0,
    createdBy: "Lead Accountant",
    status: "posted",
  },
  {
    id: "txn_4",
    partyId: "pty_2",
    date: minusDays(6),
    voucherNumber: "VCH-00014",
    description: "Supplier payment",
    amount: 300,
    type: "debit",
    runningBalance: 0,
    createdBy: "Office Admin",
    status: "posted",
  },
  {
    id: "txn_5",
    partyId: "pty_2",
    date: minusDays(1),
    voucherNumber: "VCH-00015",
    description: "Purchase invoice",
    amount: 780,
    type: "credit",
    runningBalance: 0,
    createdBy: "Lead Accountant",
    status: "posted",
  },
  {
    id: "txn_6",
    partyId: "pty_3",
    date: minusDays(2),
    voucherNumber: "VCH-00016",
    description: "Credit sale",
    amount: 500,
    type: "credit",
    runningBalance: 0,
    createdBy: "Office Admin",
    status: "posted",
  },
  {
    id: "txn_7",
    partyId: "pty_3",
    date: minusDays(1),
    voucherNumber: "VCH-00017",
    description: "Cash received",
    amount: 120,
    type: "debit",
    runningBalance: 0,
    createdBy: "Lead Accountant",
    status: "posted",
  },
];

const stockMovements: StockMovement[] = [
  {
    id: "stk_1",
    productId: "prd_1",
    type: "out",
    quantity: 1,
    reason: "Sold to Everest Traders",
    createdAt: minusDays(0),
    createdBy: "Office Admin",
  },
  {
    id: "stk_2",
    productId: "prd_2",
    type: "in",
    quantity: 4,
    reason: "Purchase batch",
    createdAt: minusDays(1),
    createdBy: "Office Admin",
  },
  {
    id: "stk_3",
    productId: "prd_4",
    type: "out",
    quantity: 3,
    reason: "Shipment",
    createdAt: minusDays(2),
    createdBy: "Lead Accountant",
  },
];

const banks: BankAccount[] = [
  {
    id: "bnk_1",
    name: "Nabil Bank",
    type: "current",
    accountNumber: "001-8273-923",
    balance: 12540,
  },
  {
    id: "bnk_2",
    name: "Global IME",
    type: "savings",
    accountNumber: "312-9811-113",
    balance: 8420,
  },
  {
    id: "bnk_3",
    name: "NIC Asia",
    type: "current",
    accountNumber: "777-1122-500",
    balance: 5300,
  },
];

const bankTransactions: BankTransaction[] = [
  {
    id: "btxn_1",
    bankId: "bnk_1",
    type: "deposit",
    amount: 2000,
    date: minusDays(1),
    reference: "Deposit slip #8812",
    createdBy: "Lead Accountant",
  },
  {
    id: "btxn_2",
    bankId: "bnk_1",
    type: "withdraw",
    amount: 500,
    date: minusDays(0),
    reference: "Cheque #1255",
    createdBy: "Office Admin",
  },
  {
    id: "btxn_3",
    bankId: "bnk_2",
    type: "cheque",
    amount: 950,
    date: minusDays(3),
    reference: "Supplier settlement",
    createdBy: "Lead Accountant",
  },
];

let notifications: NotificationItem[] = [
  {
    id: uid("ntf"),
    title: "Low stock alert",
    message: "Barcode Scanner is below reorder level",
    category: "stock",
    priority: "high",
    read: false,
    link: "/products",
    createdAt: minusDays(0),
  },
  {
    id: uid("ntf"),
    title: "Payment received",
    message: "Everest Traders paid NPR 300",
    category: "accounting",
    priority: "medium",
    read: false,
    link: "/ledger/pty_1",
    createdAt: minusDays(0),
  },
];

const users: UsersRoleInfo[] = [
  { id: "usr_1", name: "Anita KC", role: "super_admin", status: "active" },
  { id: "usr_2", name: "Rajan Lama", role: "admin", status: "active" },
  { id: "usr_3", name: "Dipak Rai", role: "accountant", status: "active" },
  { id: "usr_4", name: "Priya Shah", role: "accountant", status: "inactive" },
];

let auditLogs: AuditLog[] = [];

function wait(ms = 220) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function logAudit(action: string, entity: string, entityId: string, by: string) {
  auditLogs = [
    {
      id: uid("adt"),
      action,
      entity,
      entityId,
      by,
      at: new Date().toISOString(),
    },
    ...auditLogs,
  ].slice(0, 120);
}

function pushNotification(entry: Omit<NotificationItem, "id" | "createdAt" | "read">) {
  notifications = [
    {
      id: uid("ntf"),
      read: false,
      createdAt: new Date().toISOString(),
      ...entry,
    },
    ...notifications,
  ];
  realtimeSocket.emit("notifications:changed");
}

function voucherNo() {
  voucherCounter += 1;
  return `VCH-${String(voucherCounter).padStart(5, "0")}`;
}

function recalcParty(partyId: string) {
  const party = parties.find((item) => item.id === partyId);
  if (!party) {
    return;
  }

  const tx = partyTransactions
    .filter((item) => item.partyId === partyId)
    .sort((a, b) => +new Date(a.date) - +new Date(b.date));

  let running = party.openingBalance;
  tx.forEach((item) => {
    if (item.status !== "void") {
      running += item.type === "credit" ? item.amount : -item.amount;
    }
    item.runningBalance = running;
  });

  party.currentBalance = running;
}

function recalcBank(bankId: string) {
  const bank = banks.find((item) => item.id === bankId);
  if (!bank) {
    return;
  }

  const tx = bankTransactions.filter((item) => item.bankId === bankId);
  const opening = bank.balance - tx.reduce((total, item) => {
    if (item.type === "deposit") {
      return total + item.amount;
    }
    return total - item.amount;
  }, 0);

  bank.balance = tx.reduce((total, item) => {
    if (item.type === "deposit") {
      return total + item.amount;
    }
    return total - item.amount;
  }, opening);
}

parties.forEach((party) => recalcParty(party.id));
banks.forEach((bank) => recalcBank(bank.id));

export async function getDashboardSummary(): Promise<DashboardSummary> {
  await wait();

  const activeProducts = products.filter((item) => !item.deleted);
  const lowStock = activeProducts.filter((item) => item.quantity > 0 && item.quantity <= item.reorderLevel).length;
  const outOfStock = activeProducts.filter((item) => item.quantity === 0).length;

  const totalReceivable = parties.reduce((total, party) =>
    party.currentBalance > 0 ? total + party.currentBalance : total,
  0);
  const totalPayable = parties.reduce((total, party) =>
    party.currentBalance < 0 ? total + Math.abs(party.currentBalance) : total,
  0);

  const todayLabel = formatDate(new Date().toISOString());
  const todayTx = partyTransactions.filter(
    (tx) => tx.status !== "void" && formatDate(tx.date) === todayLabel,
  );

  const totalBankBalance = banks.reduce((total, bank) => total + bank.balance, 0);

  return {
    inventory: {
      totalProducts: activeProducts.length,
      lowStock,
      outOfStock,
    },
    accounting: {
      totalReceivable,
      totalPayable,
      todayCredit: todayTx
        .filter((item) => item.type === "credit")
        .reduce((total, item) => total + item.amount, 0),
      todayDebit: todayTx
        .filter((item) => item.type === "debit")
        .reduce((total, item) => total + item.amount, 0),
    },
    bank: {
      totalBankBalance,
    },
    daily: {
      todayTransactions: todayTx.length + bankTransactions.filter((item) => formatDate(item.date) === todayLabel).length,
      stockMovementToday: stockMovements.filter((item) => formatDate(item.createdAt) === todayLabel).length,
    },
  };
}

export async function listProducts(params: {
  search?: string;
  categoryId?: string;
  stock?: "all" | "low" | "out";
  sortBy?: "name" | "quantity" | "updatedAt";
  page?: number;
  pageSize?: number;
}) {
  await wait();

  const {
    search = "",
    categoryId = "all",
    stock = "all",
    sortBy = "updatedAt",
    page = 1,
    pageSize = 10,
  } = params;

  let rows = products.filter((item) => !item.deleted);

  if (search) {
    const key = search.toLowerCase();
    rows = rows.filter((item) =>
      [item.name, item.sku, item.unit].join(" ").toLowerCase().includes(key),
    );
  }

  if (categoryId !== "all") {
    rows = rows.filter((item) => item.categoryId === categoryId);
  }

  if (stock === "low") {
    rows = rows.filter((item) => item.quantity > 0 && item.quantity <= item.reorderLevel);
  }

  if (stock === "out") {
    rows = rows.filter((item) => item.quantity === 0);
  }

  rows = rows.sort((a, b) => {
    if (sortBy === "name") {
      return a.name.localeCompare(b.name);
    }
    if (sortBy === "quantity") {
      return b.quantity - a.quantity;
    }
    return +new Date(b.updatedAt) - +new Date(a.updatedAt);
  });

  const start = (page - 1) * pageSize;
  const end = start + pageSize;

  return {
    items: rows.slice(start, end),
    total: rows.length,
    page,
    pageSize,
  };
}

export async function saveProduct(input: Omit<Product, "id" | "createdAt" | "updatedAt"> & { id?: string }, user: SessionUser) {
  await wait();

  if (input.id) {
    const existing = products.find((item) => item.id === input.id);
    if (!existing) {
      throw new Error("Product not found");
    }

    Object.assign(existing, {
      ...input,
      updatedAt: new Date().toISOString(),
    });
    logAudit("update", "product", existing.id, user.name);
    realtimeSocket.emit("dashboard:changed");
    realtimeSocket.emit("stock:changed");
    return existing;
  }

  const created: Product = {
    ...input,
    id: uid("prd"),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  products.unshift(created);
  logAudit("create", "product", created.id, user.name);
  realtimeSocket.emit("dashboard:changed");
  realtimeSocket.emit("stock:changed");
  return created;
}

export async function softDeleteProduct(id: string, user: SessionUser) {
  await wait(150);
  const product = products.find((item) => item.id === id);
  if (!product) {
    throw new Error("Product not found");
  }

  product.deleted = true;
  product.updatedAt = new Date().toISOString();
  logAudit("soft-delete", "product", product.id, user.name);
  realtimeSocket.emit("dashboard:changed");
  realtimeSocket.emit("stock:changed");
}

export async function listCategories() {
  await wait(120);
  return [...categories].sort((a, b) => a.name.localeCompare(b.name));
}

export async function saveCategory(input: { id?: string; name: string; status: "active" | "inactive" }, user: SessionUser) {
  await wait(140);
  if (input.id) {
    const existing = categories.find((item) => item.id === input.id);
    if (!existing) {
      throw new Error("Category not found");
    }

    existing.name = input.name;
    existing.status = input.status;
    logAudit("update", "category", existing.id, user.name);
    return existing;
  }

  const created: Category = {
    id: uid("cat"),
    name: input.name,
    status: input.status,
    createdAt: new Date().toISOString(),
  };

  categories.push(created);
  logAudit("create", "category", created.id, user.name);
  return created;
}

export async function deleteCategory(id: string, user: SessionUser) {
  await wait(130);
  const existing = categories.find((item) => item.id === id);
  if (!existing) {
    throw new Error("Category not found");
  }

  existing.status = "inactive";
  logAudit("deactivate", "category", id, user.name);
}

export async function listStockMovements(params: {
  productId?: string;
  type?: StockMovementType | "all";
  dateFrom?: string;
  dateTo?: string;
}) {
  await wait(170);

  const { productId = "all", type = "all", dateFrom, dateTo } = params;
  let rows = [...stockMovements];

  if (productId !== "all") {
    rows = rows.filter((item) => item.productId === productId);
  }

  if (type !== "all") {
    rows = rows.filter((item) => item.type === type);
  }

  if (dateFrom) {
    rows = rows.filter((item) => +new Date(item.createdAt) >= +new Date(dateFrom));
  }

  if (dateTo) {
    rows = rows.filter((item) => +new Date(item.createdAt) <= +new Date(dateTo));
  }

  return rows.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
}

export async function addStockMovement(input: {
  productId: string;
  type: StockMovementType;
  quantity: number;
  reason?: string;
  createdBy: string;
}) {
  await wait(180);
  const product = products.find((item) => item.id === input.productId);
  if (!product) {
    throw new Error("Product not found");
  }

  if (input.type === "in") {
    product.quantity += input.quantity;
  } else if (input.type === "out") {
    product.quantity = Math.max(0, product.quantity - input.quantity);
  } else {
    product.quantity = input.quantity;
  }

  product.updatedAt = new Date().toISOString();

  const movement: StockMovement = {
    id: uid("stk"),
    productId: input.productId,
    type: input.type,
    quantity: input.quantity,
    reason: input.reason,
    createdAt: new Date().toISOString(),
    createdBy: input.createdBy,
  };

  stockMovements.unshift(movement);
  pushNotification({
    title: "Stock updated",
    message: `${product.name}: ${input.type} ${input.quantity} ${product.unit}`,
    category: "stock",
    priority: product.quantity <= product.reorderLevel ? "high" : "low",
    link: "/stock",
  });

  realtimeSocket.emit("stock:changed");
  realtimeSocket.emit("dashboard:changed");
  return movement;
}

export async function listParties(params: {
  search?: string;
  type?: "all" | Party["type"];
  status?: "all" | Party["status"];
  pinnedOnly?: boolean;
}) {
  await wait(180);
  const { search = "", type = "all", status = "all", pinnedOnly = false } = params;

  let rows = parties.filter((item) => !item.deleted);

  if (search) {
    const key = search.toLowerCase();
    rows = rows.filter((item) =>
      [item.name, item.phone, item.address].join(" ").toLowerCase().includes(key),
    );
  }

  if (type !== "all") {
    rows = rows.filter((item) => item.type === type);
  }

  if (status !== "all") {
    rows = rows.filter((item) => item.status === status);
  }

  if (pinnedOnly) {
    rows = rows.filter((item) => item.pinned);
  }

  return rows.sort((a, b) => {
    if ((b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) !== 0) {
      return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
    }
    return +new Date(b.lastActivityAt ?? 0) - +new Date(a.lastActivityAt ?? 0);
  });
}

export async function listRecentParties(limit = 5) {
  await wait(120);
  return [...parties]
    .filter((item) => !item.deleted)
    .sort((a, b) => +new Date(b.lastActivityAt ?? 0) - +new Date(a.lastActivityAt ?? 0))
    .slice(0, limit);
}

export async function saveParty(input: Omit<Party, "id" | "currentBalance" | "lastActivityAt"> & { id?: string }, user: SessionUser) {
  await wait(170);

  if (input.id) {
    const existing = parties.find((item) => item.id === input.id);
    if (!existing) {
      throw new Error("Party not found");
    }

    Object.assign(existing, {
      ...input,
      lastActivityAt: new Date().toISOString(),
    });

    recalcParty(existing.id);
    logAudit("update", "party", existing.id, user.name);
    realtimeSocket.emit("ledger:changed", { partyId: existing.id });
    realtimeSocket.emit("dashboard:changed");
    return existing;
  }

  const created: Party = {
    ...input,
    id: uid("pty"),
    currentBalance: input.openingBalance,
    lastActivityAt: new Date().toISOString(),
  };

  parties.unshift(created);
  logAudit("create", "party", created.id, user.name);
  realtimeSocket.emit("dashboard:changed");
  return created;
}

export async function softDeleteParty(id: string, user: SessionUser) {
  await wait(130);
  const party = parties.find((item) => item.id === id);
  if (!party) {
    throw new Error("Party not found");
  }

  party.deleted = true;
  logAudit("soft-delete", "party", id, user.name);
}

export async function pinParty(id: string) {
  await wait(90);
  const party = parties.find((item) => item.id === id);
  if (!party) {
    throw new Error("Party not found");
  }

  party.pinned = !party.pinned;
  return party;
}

export async function getPartyById(id: string) {
  await wait(100);
  return parties.find((item) => item.id === id) ?? null;
}

export async function getPartyLedger(
  partyId: string,
  filters: {
    search?: string;
    type?: "all" | LedgerType;
    dateFrom?: string;
    dateTo?: string;
  },
) {
  await wait(200);

  const party = parties.find((item) => item.id === partyId);
  if (!party) {
    throw new Error("Party not found");
  }

  recalcParty(partyId);

  const { search = "", type = "all", dateFrom, dateTo } = filters;

  let rows = partyTransactions
    .filter((item) => item.partyId === partyId)
    .sort((a, b) => +new Date(a.date) - +new Date(b.date));

  if (search) {
    const key = search.toLowerCase();
    rows = rows.filter((item) =>
      [item.description, item.voucherNumber, item.createdBy]
        .join(" ")
        .toLowerCase()
        .includes(key),
    );
  }

  if (type !== "all") {
    rows = rows.filter((item) => item.type === type);
  }

  if (dateFrom) {
    rows = rows.filter((item) => +new Date(item.date) >= +new Date(dateFrom));
  }

  if (dateTo) {
    rows = rows.filter((item) => +new Date(item.date) <= +new Date(dateTo));
  }

  const creditTotal = rows
    .filter((item) => item.status !== "void" && item.type === "credit")
    .reduce((total, item) => total + item.amount, 0);
  const debitTotal = rows
    .filter((item) => item.status !== "void" && item.type === "debit")
    .reduce((total, item) => total + item.amount, 0);

  return {
    party,
    openingBalance: party.openingBalance,
    currentBalance: party.currentBalance,
    creditTotal,
    debitTotal,
    transactions: [...rows].sort((a, b) => +new Date(b.date) - +new Date(a.date)),
  };
}

export async function addPartyTransaction(
  input: {
    partyId: string;
    amount: number;
    type: LedgerType;
    date: string;
    description?: string;
    remarks?: string;
    createdBy: string;
    status?: "draft" | "posted";
  },
  user: SessionUser,
) {
  await wait(180);

  const party = parties.find((item) => item.id === input.partyId);
  if (!party) {
    throw new Error("Party not found");
  }

  const tx: LedgerTransaction = {
    id: uid("txn"),
    partyId: input.partyId,
    date: input.date,
    voucherNumber: voucherNo(),
    description: input.description ?? `${input.type === "credit" ? "Credit" : "Debit"} entry`,
    amount: input.amount,
    type: input.type,
    runningBalance: 0,
    createdBy: input.createdBy,
    status: input.status ?? "posted",
    remarks: input.remarks,
  };

  partyTransactions.push(tx);
  party.lastActivityAt = new Date().toISOString();
  recalcParty(input.partyId);

  pushNotification({
    title: input.type === "credit" ? "Credit transaction added" : "Payment received",
    message: `${party.name}: NPR ${input.amount.toFixed(2)}`,
    category: "accounting",
    priority: "medium",
    link: `/ledger/${party.id}`,
  });

  logAudit("create", "ledger-transaction", tx.id, user.name);
  realtimeSocket.emit("ledger:changed", { partyId: input.partyId });
  realtimeSocket.emit("dashboard:changed");
  return tx;
}

export async function voidPartyTransaction(partyId: string, transactionId: string, user: SessionUser) {
  await wait(130);
  const tx = partyTransactions.find((item) => item.id === transactionId && item.partyId === partyId);
  if (!tx) {
    throw new Error("Transaction not found");
  }

  tx.status = "void";
  recalcParty(partyId);

  logAudit("void", "ledger-transaction", tx.id, user.name);
  realtimeSocket.emit("ledger:changed", { partyId });
  realtimeSocket.emit("dashboard:changed");
}

export async function listBanks() {
  await wait(120);
  return [...banks];
}

export async function getBankLedger(bankId: string) {
  await wait(180);
  const bank = banks.find((item) => item.id === bankId);
  if (!bank) {
    throw new Error("Bank not found");
  }

  const rows = bankTransactions
    .filter((item) => item.bankId === bankId)
    .sort((a, b) => +new Date(b.date) - +new Date(a.date));

  return {
    bank,
    transactions: rows,
    totalDeposit: rows
      .filter((item) => item.type === "deposit")
      .reduce((total, item) => total + item.amount, 0),
    totalWithdraw: rows
      .filter((item) => item.type !== "deposit")
      .reduce((total, item) => total + item.amount, 0),
  };
}

export async function addBankTransaction(
  input: {
    bankId: string;
    type: BankTransactionType;
    amount: number;
    date: string;
    reference: string;
    createdBy: string;
  },
  user: SessionUser,
) {
  await wait(180);
  const bank = banks.find((item) => item.id === input.bankId);
  if (!bank) {
    throw new Error("Bank not found");
  }

  const tx: BankTransaction = {
    id: uid("btxn"),
    ...input,
  };

  bankTransactions.unshift(tx);
  recalcBank(input.bankId);

  pushNotification({
    title: "Bank transaction added",
    message: `${bank.name}: ${input.type} NPR ${input.amount.toFixed(2)}`,
    category: "bank",
    priority: "medium",
    link: `/bank/${bank.id}`,
  });

  logAudit("create", "bank-transaction", tx.id, user.name);
  realtimeSocket.emit("bank:changed", { bankId: input.bankId });
  realtimeSocket.emit("dashboard:changed");
  return tx;
}

export async function getDailyOperations(date: string): Promise<DailyOperationsSummary> {
  await wait(180);

  const selected = formatDate(date);
  const dayStock = stockMovements.filter((item) => formatDate(item.createdAt) === selected);
  const dayLedger = partyTransactions.filter(
    (item) => item.status !== "void" && formatDate(item.date) === selected,
  );

  return {
    date,
    stockIn: dayStock
      .filter((item) => item.type === "in")
      .reduce((total, item) => total + item.quantity, 0),
    stockOut: dayStock
      .filter((item) => item.type === "out")
      .reduce((total, item) => total + item.quantity, 0),
    adjustments: dayStock.filter((item) => item.type === "adjustment").length,
    receivable: dayLedger
      .filter((item) => item.type === "credit")
      .reduce((total, item) => total + item.amount, 0),
    payable: dayLedger
      .filter((item) => item.type === "debit")
      .reduce((total, item) => total + item.amount, 0),
    transactionCount: dayLedger.length + dayStock.length,
  };
}

export async function getOpeningBalanceSnapshot() {
  await wait(180);
  return {
    stock: products.map((item) => ({
      productId: item.id,
      name: item.name,
      quantity: item.quantity,
    })),
    parties: parties.map((item) => ({
      partyId: item.id,
      name: item.name,
      openingBalance: item.openingBalance,
    })),
    banks: banks.map((item) => ({
      bankId: item.id,
      name: item.name,
      amount: item.balance,
    })),
  };
}

export async function applyOpeningBalance(payload: OpeningBalancePayload, user: SessionUser) {
  await wait(260);

  payload.stock.forEach((entry) => {
    const product = products.find((item) => item.id === entry.productId);
    if (product) {
      product.quantity = entry.quantity;
      product.updatedAt = new Date().toISOString();
    }
  });

  payload.parties.forEach((entry) => {
    const party = parties.find((item) => item.id === entry.partyId);
    if (party) {
      party.openingBalance = entry.openingBalance;
      recalcParty(party.id);
    }
  });

  payload.banks.forEach((entry) => {
    const bank = banks.find((item) => item.id === entry.bankId);
    if (bank) {
      bank.balance = entry.amount;
    }
  });

  logAudit("apply", "opening-balance", "system", user.name);
  pushNotification({
    title: "Opening balances updated",
    message: "Opening wizard changes were saved.",
    category: "system",
    priority: "low",
    link: "/opening-balance",
  });

  realtimeSocket.emit("dashboard:changed");
  realtimeSocket.emit("stock:changed");
  realtimeSocket.emit("ledger:changed");
  realtimeSocket.emit("bank:changed");
}

export async function listNotifications() {
  await wait(110);
  return [...notifications].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
}

export async function markNotificationRead(id: string) {
  await wait(90);
  notifications = notifications.map((item) =>
    item.id === id ? { ...item, read: true } : item,
  );
  realtimeSocket.emit("notifications:changed");
}

export async function markAllNotificationsRead() {
  await wait(90);
  notifications = notifications.map((item) => ({ ...item, read: true }));
  realtimeSocket.emit("notifications:changed");
}

export async function listUsersRoles() {
  await wait(120);
  return [...users];
}

export async function listAuditLogs() {
  await wait(130);
  return [...auditLogs];
}

