import { z } from "zod";

export const transactionSchema = z.object({
  amount: z.number().positive("Amount must be greater than 0"),
  type: z.enum(["credit", "debit"]),
  date: z.string().min(1, "Date is required"),
  remarks: z.string().optional().default(""),
  description: z.string().optional().default(""),
});

export type TransactionInput = z.infer<typeof transactionSchema>;
