"use client";

import { useCallback, useMemo, useState } from "react";

import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableCell, TableHead } from "@/components/ui/table";
import { useAppToast } from "@/hooks/use-app-toast";
import {
  useAddStockMovementMutation,
  useProductsQuery,
  useStockMovementsQuery,
} from "@/hooks/use-business-data";
import { useSavedFilters } from "@/hooks/use-saved-filters";
import { formatDate } from "@/lib/utils";

export default function StockPage() {
  const toast = useAppToast();

  const [productId, setProductId] = useState("all");
  const [type, setType] = useState<"all" | "in" | "out" | "adjustment">("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [open, setOpen] = useState(false);
  const [entryProductId, setEntryProductId] = useState("");
  const [entryType, setEntryType] = useState<"in" | "out" | "adjustment">("in");
  const [entryQty, setEntryQty] = useState("0");
  const [entryReason, setEntryReason] = useState("");

  const applySaved = useCallback((filters: Partial<Record<string, string>>) => {
    if (filters.productId !== undefined) setProductId(filters.productId);
    if (
      filters.type === "all" ||
      filters.type === "in" ||
      filters.type === "out" ||
      filters.type === "adjustment"
    ) {
      setType(filters.type);
    }
    if (filters.dateFrom !== undefined) setDateFrom(filters.dateFrom);
    if (filters.dateTo !== undefined) setDateTo(filters.dateTo);
  }, []);

  useSavedFilters(
    "stock",
    { productId, type, dateFrom, dateTo },
    applySaved,
  );

  const productListQuery = useProductsQuery({
    search: "",
    categoryId: "all",
    stock: "all",
    sortBy: "name",
    page: 1,
    pageSize: 200,
  });

  const products = productListQuery.data?.items ?? [];
  const productMap = new Map(products.map((item) => [item.id, item.name]));

  const movementsQuery = useStockMovementsQuery({
    productId,
    type,
    dateFrom: dateFrom ? new Date(dateFrom).toISOString() : undefined,
    dateTo: dateTo ? new Date(dateTo).toISOString() : undefined,
  });

  const addMutation = useAddStockMovementMutation();
  const rows = useMemo(() => movementsQuery.data ?? [], [movementsQuery.data]);

  const summary = useMemo(
    () => ({
      stockIn: rows.filter((row) => row.type === "in").reduce((t, r) => t + r.quantity, 0),
      stockOut: rows.filter((row) => row.type === "out").reduce((t, r) => t + r.quantity, 0),
      adjustments: rows.filter((row) => row.type === "adjustment").length,
    }),
    [rows],
  );

  async function submitEntry() {
    if (!entryProductId || Number(entryQty) <= 0) {
      toast.error("Select product and valid quantity");
      return;
    }

    try {
      await addMutation.mutateAsync({
        productId: entryProductId,
        type: entryType,
        quantity: Number(entryQty),
        reason: entryReason,
      });
      toast.success("Stock movement added");
      setOpen(false);
      setEntryProductId("");
      setEntryType("in");
      setEntryQty("0");
      setEntryReason("");
    } catch (error) {
      toast.error("Failed to update stock", error instanceof Error ? error.message : "Unknown error");
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Stock Movement"
        description="Track stock in, stock out, and adjustments with reasons"
        action={() => setOpen(true)}
        actionLabel="Quick Entry"
        right={<Badge variant="neutral">Saved filters enabled</Badge>}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase text-slate-500">Stock In</p>
            <p className="mt-1 text-2xl font-semibold text-emerald-600">{summary.stockIn}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase text-slate-500">Stock Out</p>
            <p className="mt-1 text-2xl font-semibold text-rose-600">{summary.stockOut}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase text-slate-500">Adjustments</p>
            <p className="mt-1 text-2xl font-semibold text-amber-600">{summary.adjustments}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="grid gap-3 pt-5 md:grid-cols-4">
          <Select value={productId} onChange={(event) => setProductId(event.target.value)}>
            <option value="all">All products</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </Select>
          <Select
            value={type}
            onChange={(event) =>
              setType(event.target.value as "all" | "in" | "out" | "adjustment")
            }
          >
            <option value="all">All types</option>
            <option value="in">Stock In</option>
            <option value="out">Stock Out</option>
            <option value="adjustment">Adjustment</option>
          </Select>
          <Input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} />
          <Input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} />
        </CardContent>
      </Card>

      {movementsQuery.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-11 w-full rounded-lg" />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="pt-5">
            <Table>
              <thead>
                <tr>
                  <TableHead>Date</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>By</TableHead>
                </tr>
              </thead>
              <tbody>
                {rows.map((movement) => (
                  <tr key={movement.id}>
                    <TableCell>{formatDate(movement.createdAt)}</TableCell>
                    <TableCell>{productMap.get(movement.productId) ?? movement.productId}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          movement.type === "in"
                            ? "success"
                            : movement.type === "out"
                              ? "danger"
                              : "warning"
                        }
                      >
                        {movement.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">{movement.quantity}</TableCell>
                    <TableCell>{movement.reason || "-"}</TableCell>
                    <TableCell>{movement.createdBy}</TableCell>
                  </tr>
                ))}
              </tbody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Quick Stock Entry"
        description="Fast daily inventory update"
      >
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Product</label>
            <Select value={entryProductId} onChange={(event) => setEntryProductId(event.target.value)}>
              <option value="">Select product</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Type</label>
              <Select
                value={entryType}
                onChange={(event) =>
                  setEntryType(event.target.value as "in" | "out" | "adjustment")
                }
              >
                <option value="in">Stock In</option>
                <option value="out">Stock Out</option>
                <option value="adjustment">Adjustment</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Quantity</label>
              <Input
                type="number"
                value={entryQty}
                onChange={(event) => setEntryQty(event.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Reason</label>
            <Input
              value={entryReason}
              onChange={(event) => setEntryReason(event.target.value)}
              placeholder="Adjustment reason, sale reference, etc"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submitEntry}>Save Movement</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

