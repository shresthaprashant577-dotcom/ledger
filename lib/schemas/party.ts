import { z } from "zod";

const phoneRegex = /^[0-9+()\-\s]{7,18}$/;

export const partySchema = z.object({
  name: z.string().min(2, "Party name is required"),
  phone: z
    .string()
    .regex(phoneRegex, "Please provide a valid phone number"),
  type: z.enum(["customer", "supplier", "both"]),
  address: z.string().min(2, "Address is required"),
  openingBalance: z.number(),
  status: z.enum(["active", "inactive"]),
  remarks: z.string().optional().default(""),
});

export type PartyInput = z.infer<typeof partySchema>;
