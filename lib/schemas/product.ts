import { z } from "zod";

export const productSchema = z.object({
  name: z.string().min(2, "Product name is required"),
  sku: z.string().min(2, "SKU is required"),
  categoryId: z.string().min(1, "Category is required"),
  costPrice: z.number().nonnegative("Cost price cannot be negative"),
  sellingPrice: z.number().nonnegative("Selling price cannot be negative"),
  quantity: z.number().nonnegative("Quantity cannot be negative"),
  reorderLevel: z.number().nonnegative("Reorder level cannot be negative"),
  unit: z.string().min(1, "Unit is required"),
  description: z.string().default(""),
  status: z.enum(["active", "inactive"]),
});

export type ProductInput = z.infer<typeof productSchema>;
