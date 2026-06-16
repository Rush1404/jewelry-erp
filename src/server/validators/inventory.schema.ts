import { z } from "zod";

const emptyToUndefined = (v: unknown) =>
  v === "" || v === null ? undefined : v;

export const INVENTORY_STATUSES = [
  "in_stock",
  "reserved",
  "sold",
  "out_for_repair",
  "on_memo",
  "consignment",
  "lost",
] as const;

export type InventoryStatus = (typeof INVENTORY_STATUSES)[number];

export const STATUS_LABELS: Record<InventoryStatus, string> = {
  in_stock: "In Stock",
  reserved: "Reserved",
  sold: "Sold",
  out_for_repair: "Out for Repair",
  on_memo: "On Memo",
  consignment: "Consignment",
  lost: "Lost",
};

export const createUnitsSchema = z.object({
  item_id: z.string().uuid("Please select an item"),
  quantity: z.coerce.number().int().min(1, "Min 1").max(200, "Max 200").default(1),
  status: z.enum(INVENTORY_STATUSES).default("in_stock"),
  location: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  acquisition_cost: z.preprocess(
    emptyToUndefined,
    z.coerce.number().nonnegative("Cannot be negative").optional()
  ),
  acquired_from_vendor_id: z.preprocess(
    emptyToUndefined,
    z.string().uuid().optional()
  ),
  serial_number: z.preprocess(emptyToUndefined, z.string().trim().optional()),
});

export type CreateUnitsInput = z.input<typeof createUnitsSchema>;
export type CreateUnitsParsed = z.output<typeof createUnitsSchema>;
