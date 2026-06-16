import { z } from "zod";

const emptyToUndefined = (v: unknown) =>
  v === "" || v === null ? undefined : v;

export const customerSchema = z.object({
  full_name: z.string().trim().min(1, "Name is required"),
  email: z.preprocess(
    emptyToUndefined,
    z.string().trim().email("Enter a valid email").optional()
  ),
  phone: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  address: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  ring_size: z.preprocess(
    emptyToUndefined,
    z.coerce.number().min(0, "Invalid").max(20, "Invalid").optional()
  ),
  preferences: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  birthday: z.preprocess(emptyToUndefined, z.string().optional()), // YYYY-MM-DD
  notes: z.preprocess(emptyToUndefined, z.string().trim().optional()),
});

export type CustomerInput = z.input<typeof customerSchema>;
export type CustomerParsed = z.output<typeof customerSchema>;