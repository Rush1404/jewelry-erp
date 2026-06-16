import { z } from "zod";

const emptyToUndefined = (v: unknown) =>
  v === "" || v === null ? undefined : v;

export const invoiceLineSchema = z.object({
  inventory_unit_id: z.preprocess(emptyToUndefined, z.string().uuid().optional()),
  item_id: z.preprocess(emptyToUndefined, z.string().uuid().optional()),
  description: z.string().trim().min(1, "Description required"),
  unit_price: z.preprocess(
    emptyToUndefined,
    z.coerce.number({ invalid_type_error: "Price required" }).nonnegative("Cannot be negative")
  ),
  quantity: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1, "Min 1").default(1)
  ),
});

export const invoiceSchema = z.object({
  customer_id: z.preprocess(emptyToUndefined, z.string().uuid().optional()),
  status: z.enum(["draft", "issued", "paid"]).default("issued"),
  discount: z.preprocess(
    emptyToUndefined,
    z.coerce.number().nonnegative("Cannot be negative").default(0)
  ),
  tax_rate: z.preprocess(
    emptyToUndefined,
    z.coerce.number().nonnegative().max(1, "Use a decimal, e.g. 0.13").default(0.13)
  ),
  notes: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  line_items: z.array(invoiceLineSchema).min(1, "Add at least one line item"),
});

export type InvoiceInput = z.input<typeof invoiceSchema>;
export type InvoiceParsed = z.output<typeof invoiceSchema>;
export type InvoiceLineInput = z.input<typeof invoiceLineSchema>;