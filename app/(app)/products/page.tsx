"use client";

import { useCallback, useMemo, useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Drawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableCell, TableHead } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useAppToast } from "@/hooks/use-app-toast";
import {
  useCategoriesQuery,
  useDeleteProductMutation,
  useProductsQuery,
  useSaveProductMutation,
} from "@/hooks/use-business-data";
import { useDebounce } from "@/hooks/use-debounce";
import { useSavedFilters } from "@/hooks/use-saved-filters";
import { productSchema } from "@/lib/schemas/product";
import type { Product } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { useShellStore } from "@/stores/use-shell-store";

type ProductForm = {
  name: string;
  sku: string;
  categoryId: string;
  costPrice: number;
  sellingPrice: number;
  quantity: number;
  reorderLevel: number;
  unit: string;
  description: string;
  status: "active" | "inactive";
};

const initialForm: ProductForm = {
  name: "",
  sku: "",
  categoryId: "",
  costPrice: 0,
  sellingPrice: 0,
  quantity: 0,
  reorderLevel: 0,
  unit: "pcs",
  description: "",
  status: "active",
};

export default function ProductsPage() {
  const toast = useAppToast();
  const openQuickAction = useShellStore((state) => state.openQuickAction);

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [stock, setStock] = useState<"all" | "low" | "out">("all");
  const [sortBy, setSortBy] = useState<"name" | "quantity" | "updatedAt">("updatedAt");
  const [page, setPage] = useState(1);
  const [pageSize] = useState(8);

  const [formOpen, setFormOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [drawerProduct, setDrawerProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductForm>(initialForm);

  const applySaved = useCallback((filters: Partial<Record<string, string>>) => {
    if (filters.search !== undefined) setSearch(filters.search);
    if (filters.categoryId !== undefined) setCategoryId(filters.categoryId);
    if (filters.stock === "all" || filters.stock === "low" || filters.stock === "out") {
      setStock(filters.stock);
    }
    if (
      filters.sortBy === "name" ||
      filters.sortBy === "quantity" ||
      filters.sortBy === "updatedAt"
    ) {
      setSortBy(filters.sortBy);
    }
  }, []);

  useSavedFilters(
    "products",
    { search, categoryId, stock, sortBy },
    applySaved,
  );

  const debouncedSearch = useDebounce(search, 400);

  const categoriesQuery = useCategoriesQuery();
  const productsQuery = useProductsQuery({
    search: debouncedSearch,
    categoryId,
    stock,
    sortBy,
    page,
    pageSize,
  });

  const saveMutation = useSaveProductMutation();
  const deleteMutation = useDeleteProductMutation();

  const rows = useMemo(() => productsQuery.data?.items ?? [], [productsQuery.data?.items]);
  const total = productsQuery.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / pageSize));

  const summary = useMemo(() => {
    return rows.reduce(
      (acc, product) => {
        acc.stockValue += product.quantity * product.costPrice;
        if (product.quantity <= product.reorderLevel) {
          acc.lowStock += 1;
        }
        return acc;
      },
      { stockValue: 0, lowStock: 0 },
    );
  }, [rows]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    (categoriesQuery.data ?? []).forEach((category) => {
      map.set(category.id, category.name);
    });
    return map;
  }, [categoriesQuery.data]);

  function openCreate() {
    setActiveProduct(null);
    setForm(initialForm);
    setFormOpen(true);
  }

  function openEdit(product: Product) {
    setActiveProduct(product);
    setForm({
      name: product.name,
      sku: product.sku,
      categoryId: product.categoryId,
      costPrice: product.costPrice,
      sellingPrice: product.sellingPrice,
      quantity: product.quantity,
      reorderLevel: product.reorderLevel,
      unit: product.unit,
      description: product.description,
      status: product.status,
    });
    setFormOpen(true);
  }

  async function submitForm() {
    const parsed = productSchema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid product data");
      return;
    }

    try {
      await saveMutation.mutateAsync({
        id: activeProduct?.id,
        ...parsed.data,
      });
      toast.success(activeProduct ? "Product updated" : "Product created");
      setFormOpen(false);
    } catch (error) {
      toast.error(
        "Failed to save product",
        error instanceof Error ? error.message : "Unknown error",
      );
    }
  }

  async function removeProduct(product: Product) {
    if (!window.confirm(`Soft delete ${product.name}?`)) {
      return;
    }

    try {
      await deleteMutation.mutateAsync(product.id);
      toast.success("Product moved to soft-delete state");
    } catch (error) {
      toast.error("Delete failed", error instanceof Error ? error.message : "Unknown error");
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Products"
        description="Debounced search, filters, pagination, and drawer details"
        action={openCreate}
        actionLabel="Add Product"
        right={<Badge variant="neutral">Saved filters enabled</Badge>}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase tracking-wide text-slate-500">Showing</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{total}</p>
            <p className="text-xs text-slate-500">Matched products</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase tracking-wide text-slate-500">Stock Value</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{formatCurrency(summary.stockValue)}</p>
            <p className="text-xs text-slate-500">Based on current page</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase tracking-wide text-slate-500">Low Stock</p>
            <p className="mt-1 text-2xl font-semibold text-rose-600">{summary.lowStock}</p>
            <p className="text-xs text-slate-500">Products at reorder threshold</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="pt-5">
          <div className="grid gap-3 md:grid-cols-4">
            <Input
              placeholder="Search by name, SKU, unit"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
            <Select
              value={categoryId}
              onChange={(event) => {
                setCategoryId(event.target.value);
                setPage(1);
              }}
            >
              <option value="all">All categories</option>
              {(categoriesQuery.data ?? []).map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
            <Select
              value={stock}
              onChange={(event) => setStock(event.target.value as "all" | "low" | "out")}
            >
              <option value="all">All stock</option>
              <option value="low">Low stock</option>
              <option value="out">Out of stock</option>
            </Select>
            <Select
              value={sortBy}
              onChange={(event) =>
                setSortBy(event.target.value as "name" | "quantity" | "updatedAt")
              }
            >
              <option value="updatedAt">Latest updated</option>
              <option value="name">Name A-Z</option>
              <option value="quantity">Quantity high-low</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {productsQuery.isLoading ? (
        <div className="grid gap-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-11 w-full rounded-lg" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          title="No products found"
          description="Adjust filters or create your first product."
          actionLabel="Create Product"
          onAction={openCreate}
        />
      ) : (
        <Card>
          <CardContent className="pt-5">
            <Table>
              <thead>
                <tr>
                  <TableHead>Name</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Selling</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </tr>
              </thead>
              <tbody>
                {rows.map((product) => (
                  <tr key={product.id} className="hover:bg-slate-50">
                    <TableCell>
                      <button className="text-left font-medium text-slate-800" onClick={() => setDrawerProduct(product)}>
                        {product.name}
                      </button>
                    </TableCell>
                    <TableCell>{product.sku}</TableCell>
                    <TableCell>{categoryMap.get(product.categoryId) ?? "-"}</TableCell>
                    <TableCell className="text-right">{product.quantity}</TableCell>
                    <TableCell className="text-right">{formatCurrency(product.sellingPrice)}</TableCell>
                    <TableCell>
                      {product.quantity === 0 ? (
                        <Badge variant="danger">Out</Badge>
                      ) : product.quantity <= product.reorderLevel ? (
                        <Badge variant="warning">Low</Badge>
                      ) : (
                        <Badge variant="success">Healthy</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => openEdit(product)}>
                          Edit
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => openQuickAction("stock", { targetId: product.id, type: "adjustment" })}>
                          Adjust
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => removeProduct(product)}>
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  </tr>
                ))}
              </tbody>
            </Table>

            <div className="mt-4 flex items-center justify-between">
              <p className="text-sm text-slate-500">
                Showing {(page - 1) * pageSize + 1} - {Math.min(page * pageSize, total)} of {total}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                >
                  Prev
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((value) => Math.min(pages, value + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={activeProduct ? "Edit Product" : "Add Product"}
        description="Validation includes no negative values and required fields"
      >
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Name">
            <Input value={form.name} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} />
          </Field>
          <Field label="SKU">
            <Input value={form.sku} onChange={(event) => setForm((prev) => ({ ...prev, sku: event.target.value }))} />
          </Field>
          <Field label="Category">
            <Select value={form.categoryId} onChange={(event) => setForm((prev) => ({ ...prev, categoryId: event.target.value }))}>
              <option value="">Select category</option>
              {(categoriesQuery.data ?? []).map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Unit">
            <Input value={form.unit} onChange={(event) => setForm((prev) => ({ ...prev, unit: event.target.value }))} />
          </Field>
          <Field label="Cost Price (NPR)">
            <Input
              type="number"
              value={form.costPrice}
              onChange={(event) => setForm((prev) => ({ ...prev, costPrice: Number(event.target.value) }))}
            />
          </Field>
          <Field label="Selling Price (NPR)">
            <Input
              type="number"
              value={form.sellingPrice}
              onChange={(event) => setForm((prev) => ({ ...prev, sellingPrice: Number(event.target.value) }))}
            />
          </Field>
          <Field label="Quantity">
            <Input
              type="number"
              value={form.quantity}
              onChange={(event) => setForm((prev) => ({ ...prev, quantity: Number(event.target.value) }))}
            />
          </Field>
          <Field label="Reorder Level">
            <Input
              type="number"
              value={form.reorderLevel}
              onChange={(event) => setForm((prev) => ({ ...prev, reorderLevel: Number(event.target.value) }))}
            />
          </Field>
          <Field label="Status">
            <Select
              value={form.status}
              onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value as "active" | "inactive" }))}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </Select>
          </Field>
          <Field label="Description" className="md:col-span-2">
            <Textarea
              value={form.description}
              onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
            />
          </Field>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setFormOpen(false)}>
            Cancel
          </Button>
          <Button onClick={submitForm}>{activeProduct ? "Update" : "Create"}</Button>
        </div>
      </Modal>

      <Drawer open={Boolean(drawerProduct)} onClose={() => setDrawerProduct(null)} title="Product Overview">
        {drawerProduct ? (
          <div className="space-y-3 text-sm">
            <Info label="Name" value={drawerProduct.name} />
            <Info label="SKU" value={drawerProduct.sku} />
            <Info label="Category" value={categoryMap.get(drawerProduct.categoryId) ?? "-"} />
            <Info label="Cost" value={formatCurrency(drawerProduct.costPrice)} />
            <Info label="Selling" value={formatCurrency(drawerProduct.sellingPrice)} />
            <Info label="Quantity" value={`${drawerProduct.quantity} ${drawerProduct.unit}`} />
            <Info label="Reorder Level" value={String(drawerProduct.reorderLevel)} />
            <Info label="Description" value={drawerProduct.description || "-"} />
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}

function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="mb-1 block text-xs font-medium text-slate-600">{label}</label>
      {children}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 p-3">
      <p className="text-xs uppercase text-slate-500">{label}</p>
      <p className="mt-1 font-medium text-slate-800">{value}</p>
    </div>
  );
}

