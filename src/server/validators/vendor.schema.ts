import { z } from "zod";

const emptyToUndefined = (v: unknown) =>
  v === "" || v === null ? undefined : v;

export const vendorSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  contact_name: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  email: z.preprocess(
    emptyToUndefined,
    z.string().trim().email("Enter a valid email").optional()
  ),
  phone: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  address: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  payment_terms: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  notes: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  is_active: z.boolean().default(true),
});

export type VendorInput = z.input<typeof vendorSchema>;
export type VendorParsed = z.output<typeof vendorSchema>;