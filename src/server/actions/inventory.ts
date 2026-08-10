"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  createUnitsSchema,
  type CreateUnitsInput,
} from "@/server/validators/inventory.schema";

export type CreateUnitsResult =
  | { ok: true; units: { id: string; barcode: string }[] }
  | { ok: false; message: string };

// Crockford-style alphabet — no I, L, O, U to avoid scan/read ambiguity.
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

function generateBarcode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  let body = "";
  for (const b of bytes) body += ALPHABET[b % ALPHABET.length];
  return `INV-${body}`;
}

/**
 * Creates `quantity` physical units for an item, each with its own unique
 * barcode. Barcodes are random over a ~1B space; the single-statement batch
 * insert is atomic, so on the rare unique collision (23505) we regenerate the
 * whole batch and retry. Either all units are created or none are.
 */
export async function createInventoryUnits(
  input: CreateUnitsInput
): Promise<CreateUnitsResult> {
  const parsed = createUnitsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Invalid unit data. Please review the form." };
  }
  const data = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "You must be signed in." };

  const buildRows = () =>
    Array.from({ length: data.quantity }, () => ({
      item_id: data.item_id,
      barcode: generateBarcode(),
      status: data.status,
      location: data.location ?? null,
      acquisition_cost: data.acquisition_cost ?? null,
      acquired_from_vendor_id: data.acquired_from_vendor_id ?? null,
      serial_number: data.serial_number ?? null,
      created_by: user.id,
    }));

  for (let attempt = 0; attempt < 3; attempt++) {
    const { data: inserted, error } = await supabase
      .from("inventory_units")
      .insert(buildRows())
      .select("id, barcode");

    if (!error) {
      revalidatePath("/inventory");
      return { ok: true, units: inserted ?? [] };
    }
    if (error.code === "23505") continue; // barcode collision — regenerate & retry
    if (error.code === "42501") {
      return { ok: false, message: "You don't have permission to add inventory." };
    }
    if (error.code === "23503") {
      return { ok: false, message: "That item no longer exists." };
    }
    return { ok: false, message: error.message };
  }

  return { ok: false, message: "Could not generate a unique barcode. Try again." };
}

// =============================================================================
// Append this to the bottom of src/server/actions/inventory.ts
// If not already present at the top of that file, add:
//   import { createClient } from "@/lib/supabase/server";
//   import { revalidatePath } from "next/cache";
// (createInventoryUnits already needs both, so they're almost certainly there.)
// =============================================================================

export type DeleteUnitResult = { ok: true } | { ok: false; message: string };

/**
 * Deletes a single inventory unit (one barcoded physical piece).
 * invoice_line_items.inventory_unit_id and memo_line_items.inventory_unit_id
 * are both ON DELETE SET NULL, so past invoices/memos keep their frozen
 * description + price snapshot and simply lose the live link — historical
 * sales records are never affected by this.
 */
export async function deleteInventoryUnit(id: string): Promise<DeleteUnitResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "You must be signed in." };

  const { error } = await supabase.from("inventory_units").delete().eq("id", id);

  if (error) {
    if (error.code === "42501") {
      return { ok: false, message: "You don't have permission to delete inventory units." };
    }
    return { ok: false, message: error.message };
  }

  revalidatePath("/inventory");
  revalidatePath("/items");
  revalidatePath("/dashboard");
  return { ok: true };
}