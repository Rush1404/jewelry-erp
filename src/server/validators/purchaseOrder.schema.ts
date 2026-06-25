import { z } from "zod";

const emptyToUndefined = (v: unknown) =>
  v === "" || v === null ? undefined : v;

export const PO_STATUSES = [
  "draft",
  "on_order",
  "partial",
  "received",
  "cancelled",
] as const;

export const PO_STATUS_LABELS: Record<(typeof PO_STATUSES)[number], string> = {
  draft: "Draft",
  on_order: "On Order",
  partial: "Partially Received",
  received: "Received",
  cancelled: "Cancelled",
};

export const CURRENCIES = ["CAD", "USD", "INR", "EUR", "GBP"] as const;

export const poLineSchema = z.object({
  item_no: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  description: z.string().trim().min(1, "Description required"),
  quantity: z.preprocess(
    emptyToUndefined,
    z.coerce.number({ invalid_type_error: "Qty required" }).positive("Must be > 0").default(1)
  ),
  unit_cost: z.preprocess(
    emptyToUndefined,
    z.coerce.number().nonnegative("Cannot be negative").default(0)
  ),
});

export const purchaseOrderSchema = z.object({
  vendor_id: z.preprocess(emptyToUndefined, z.string().uuid().optional()),
  status: z.enum(PO_STATUSES).default("on_order"),
  order_date: z.preprocess(emptyToUndefined, z.string().optional()),
  req_receipt_date: z.preprocess(emptyToUndefined, z.string().optional()),
  carrier: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  currency: z.enum(CURRENCIES).default("CAD"),
  ship_to_name: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  ship_to_address: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  terms: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  notes: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  line_items: z.array(poLineSchema).min(1, "Add at least one line item"),
});

export type PurchaseOrderInput = z.input<typeof purchaseOrderSchema>;
export type PurchaseOrderParsed = z.output<typeof purchaseOrderSchema>;
export type PoLineInput = z.input<typeof poLineSchema>;