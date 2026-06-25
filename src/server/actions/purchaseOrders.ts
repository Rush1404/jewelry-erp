"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  purchaseOrderSchema,
  type PurchaseOrderParsed,
} from "@/server/validators/purchaseOrder.schema";

export type CreatePoResult =
  | { ok: true; id: string; poNumber: string }
  | { ok: false; message: string };

export async function createPurchaseOrder(
  input: PurchaseOrderParsed
): Promise<CreatePoResult> {
  const parsed = purchaseOrderSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Invalid purchase order data." };
  const d = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "You must be signed in." };

  const p_header = {
    vendor_id: d.vendor_id ?? null,
    status: d.status,
    order_date: d.order_date ?? null,
    req_receipt_date: d.req_receipt_date ?? null,
    carrier: d.carrier ?? null,
    currency: d.currency,
    ship_to_name: d.ship_to_name ?? null,
    ship_to_address: d.ship_to_address ?? null,
    terms: d.terms ?? null,
    notes: d.notes ?? null,
  };

  const p_items = d.line_items.map((l) => ({
    item_no: l.item_no ?? null,
    description: l.description,
    quantity: l.quantity,
    unit_cost: l.unit_cost,
  }));

  const { data, error } = await supabase.rpc("create_purchase_order", {
    p_header,
    p_items,
  });

  if (error) {
    if (error.code === "42501")
      return { ok: false, message: "You don't have permission to create purchase orders." };
    return { ok: false, message: error.message };
  }

  revalidatePath("/purchase-orders");
  const res = data as { id: string; po_number: string };
  return { ok: true, id: res.id, poNumber: res.po_number };
}