"use client";

import { useMemo, useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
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
  useCategoriesQuery,
  useDeleteCategoryMutation,
  useSaveCategoryMutation,
} from "@/hooks/use-business-data";
import { categorySchema } from "@/lib/schemas/category";
import { formatDate } from "@/lib/utils";

export default function CategoriesPage() {
  const toast = useAppToast();
  const categoriesQuery = useCategoriesQuery();
  const saveMutation = useSaveCategoryMutation();
  const deleteMutation = useDeleteCategoryMutation();

  const [open, setOpen] = useState(false);
  const [id, setId] = useState<string | undefined>();
  const [name, setName] = useState("");
  const [status, setStatus] = useState<"active" | "inactive">("active");
  const [search, setSearch] = useState("");

  const rows = useMemo(() => {
    const key = search.trim().toLowerCase();
    return (categoriesQuery.data ?? []).filter((row) =>
      [row.name, row.status].join(" ").toLowerCase().includes(key),
    );
  }, [categoriesQuery.data, search]);

  const summary = useMemo(
    () => ({
      total: rows.length,
      active: rows.filter((row) => row.status === "active").length,
      inactive: rows.filter((row) => row.status === "inactive").length,
    }),
    [rows],
  );

  function openCreate() {
    setId(undefined);
    setName("");
    setStatus("active");
    setOpen(true);
  }

  function openEdit(category: { id: string; name: string; status: "active" | "inactive" }) {
    setId(category.id);
    setName(category.name);
    setStatus(category.status);
    setOpen(true);
  }

  async function submit() {
    const parsed = categorySchema.safeParse({ name, status });

    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid category");
      return;
    }

    try {
      await saveMutation.mutateAsync({ id, ...parsed.data });
      toast.success(id ? "Category updated" : "Category created");
      setOpen(false);
    } catch (error) {
      toast.error("Save failed", error instanceof Error ? error.message : "Unknown error");
    }
  }

  async function deactivate(categoryId: string) {
    if (!window.confirm("Deactivate this category?")) {
      return;
    }

    try {
      await deleteMutation.mutateAsync(categoryId);
      toast.success("Category deactivated");
    } catch (error) {
      toast.error("Action failed", error instanceof Error ? error.message : "Unknown error");
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Categories"
        description="Clean category management with status control"
        action={openCreate}
        actionLabel="Add Category"
      />

      <div className="grid gap-3 sm:grid-cols-4">
        <Card className="sm:col-span-2">
          <CardContent className="pt-5">
            <Input
              placeholder="Search category"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase text-slate-500">Active</p>
            <p className="mt-1 text-2xl font-semibold text-emerald-600">{summary.active}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase text-slate-500">Inactive</p>
            <p className="mt-1 text-2xl font-semibold text-amber-600">{summary.inactive}</p>
          </CardContent>
        </Card>
      </div>

      {categoriesQuery.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-11 w-full rounded-lg" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          title="No categories"
          description="Create your first category to classify products."
          actionLabel="Create Category"
          onAction={openCreate}
        />
      ) : (
        <Card>
          <CardContent className="pt-5">
            <Table>
              <thead>
                <tr>
                  <TableHead>Name</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </tr>
              </thead>
              <tbody>
                {rows.map((category) => (
                  <tr key={category.id}>
                    <TableCell>{category.name}</TableCell>
                    <TableCell>
                      <Badge variant={category.status === "active" ? "success" : "warning"}>
                        {category.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatDate(category.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => openEdit(category)}>
                          Edit
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => deactivate(category.id)}>
                          Deactivate
                        </Button>
                      </div>
                    </TableCell>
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
        title={id ? "Edit Category" : "Add Category"}
        description="Small, fast form for category setup"
      >
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Name</label>
            <Input value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Status</label>
            <Select value={status} onChange={(event) => setStatus(event.target.value as "active" | "inactive") }>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submit}>{id ? "Save" : "Create"}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
