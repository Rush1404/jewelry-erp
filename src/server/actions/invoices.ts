"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { invoiceSchema, type InvoiceParsed } from "@/server/validators/invoice.schema";

export type CreateInvoiceResult =
  | { ok: true; id: string; invoiceNumber: string }
  | { ok: false; message: string };

export async function createInvoice(
  input: InvoiceParsed
): Promise<CreateInvoiceResult> {
  const parsed = invoiceSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Invalid invoice data." };
  const d = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "You must be signed in." };

  const p_lines = d.line_items.map((l) => ({
    inventory_unit_id: l.inventory_unit_id ?? null,
    item_id: l.item_id ?? null,
    description: l.description,
    unit_price: l.unit_price,
    quantity: l.quantity,
  }));

  const { data, error } = await supabase.rpc("create_invoice", {
    p_customer_id: d.customer_id ?? null,
    p_status: d.status,
    p_discount: d.discount,
    p_tax_rate: d.tax_rate,
    p_notes: d.notes ?? null,
    p_lines,
  });

  if (error) {
    if (error.code === "42501")
      return { ok: false, message: "You don't have permission to create invoices." };
    // Surface the RPC's RAISE messages (e.g. "A unit is no longer available").
    return { ok: false, message: error.message };
  }

  revalidatePath("/invoices");
  revalidatePath("/inventory");
  const res = data as { id: string; invoice_number: string };
  return { ok: true, id: res.id, invoiceNumber: res.invoice_number };
}

export type UnitLookup =
  | {
      ok: true;
      unit: {
        id: string;
        barcode: string;
        item_id: string;
        name: string;
        sku: string;
        retail_price: number | null;
      };
    }
  | { ok: false; message: string };

/** Resolve a scanned/typed barcode to a sellable unit + its item details. */
export async function lookupUnitByBarcode(barcode: string): Promise<UnitLookup> {
  const code = barcode.trim();
  if (!code) return { ok: false, message: "Enter a barcode." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("inventory_units")
    .select(`id, barcode, status, item:items ( id, name, sku, retail_price )`)
    .eq("barcode", code)
    .maybeSingle();

  if (error) return { ok: false, message: error.message };
  if (!data) return { ok: false, message: `No unit found for "${code}".` };

  const status = data.status as string;
  if (status === "sold")
    return { ok: false, message: "That piece is already sold." };
  if (!["in_stock", "reserved"].includes(status))
    return { ok: false, message: `Unit not sellable (status: ${status}).` };

  const item = (Array.isArray(data.item) ? data.item[0] : data.item) as {
    id?: string;
    name?: string;
    sku?: string;
    retail_price?: number;
  } | null;

  return {
    ok: true,
    unit: {
      id: data.id as string,
      barcode: data.barcode as string,
      item_id: item?.id ?? "",
      name: item?.name ?? "Item",
      sku: item?.sku ?? "",
      retail_price: item?.retail_price ?? null,
    },
  };
}