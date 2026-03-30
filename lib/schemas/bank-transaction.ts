import { z } from "zod";

export const bankTransactionSchema = z.object({
  bankId: z.string().min(1, "Bank is required"),
  type: z.enum(["deposit", "withdraw", "cheque"]),
  amount: z.number().positive("Amount must be greater than 0"),
  date: z.string().min(1, "Date is required"),
  reference: z.string().min(2, "Reference is required"),
});

export type BankTransactionInput = z.infer<typeof bankTransactionSchema>;
