"use server";

import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { itemSchema, type ItemParsed } from "@/server/validators/item.schema";

export type CreateItemResult =
  | { ok: true; id: string }
  | { ok: false; message: string };

/**
 * Resolves a free-text metal name to a metal_types.id, creating the row if it
 * doesn't already exist (case-insensitive match). Keeps the items.metal_type_id
 * FK — and every join that reads metal_types.name — working with a textbox.
 */
async function resolveMetalTypeId(
  supabase: SupabaseClient,
  name?: string | null
): Promise<number | null> {
  const trimmed = name?.trim();
  if (!trimmed) return null;

  const { data: existing } = await supabase
    .from("metal_types")
    .select("id")
    .ilike("name", trimmed)
    .limit(1)
    .maybeSingle();
  if (existing) return existing.id as number;

  const { data: created, error } = await supabase
    .from("metal_types")
    .insert({ name: trimmed })
    .select("id")
    .single();

  if (error) {
    // Likely a concurrent insert of the same name — re-read and use that row.
    const { data: again } = await supabase
      .from("metal_types")
      .select("id")
      .ilike("name", trimmed)
      .limit(1)
      .maybeSingle();
    return (again?.id as number) ?? null;
  }
  return created.id as number;
}

/**
 * Creates an item and its gemstones in one transaction. The image is uploaded
 * AFTER this returns (named by the new id) and attached via setItemImage(),
 * which prevents orphaned uploads on a failed insert.
 */
export async function createItem(input: ItemParsed): Promise<CreateItemResult> {
  // Defense in depth — never trust the client even though RHF validated.
  const parsed = itemSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Invalid item data. Please review the form." };
  }
  const data = parsed.data;

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "You must be signed in." };

  // Free-text metal → metal_types.id (find or create).
  const metalTypeId = await resolveMetalTypeId(supabase, data.metal_type);

  // Shape the JSONB payloads for the RPC. Map form `cut` -> db `cut_grade`.
  const p_item = {
    sku: data.sku,
    name: data.name,
    description: data.description ?? null,
    category: data.category ?? null,
    metal_type_id: metalTypeId,
    gross_weight: data.gross_weight ?? null,
    metal_weight: data.metal_weight ?? null,
    vendor_id: data.vendor_id ?? null,
    cost_price: data.cost_price ?? null,
    labor_cost: data.labor_cost ?? 0,
    retail_price: data.retail_price,
    image_path: null, // set after creation, named by the new item id
  };

  const p_gemstones = data.gemstones.map((g) => ({
    stone_type: g.stone_type,
    shape: g.shape ?? null,
    carat: g.carat ?? null,
    cut_grade: g.cut ?? null,
    clarity: g.clarity ?? null,
    color: g.color ?? null,
    quantity: g.quantity ?? 1,
    certificate: g.certificate ?? null,
  }));

  const { data: newId, error } = await supabase.rpc(
    "create_item_with_gemstones",
    { p_item, p_gemstones }
  );

  if (error) {
    // 23505 = unique_violation (duplicate SKU). 42501 = RLS denied.
    if (error.code === "23505") {
      return { ok: false, message: `SKU "${data.sku}" already exists.` };
    }
    if (error.code === "42501") {
      return { ok: false, message: "You don't have permission to add items." };
    }
    return { ok: false, message: error.message };
  }

  revalidatePath("/items");
  return { ok: true, id: newId as string };
}

/**
 * Attaches an uploaded image path to an existing item. Called after the row
 * exists so the storage object can be named by the item id (unique, stable).
 */
export async function setItemImage(
  itemId: string,
  imagePath: string
): Promise<{ ok: boolean; message?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "You must be signed in." };

  const { error } = await supabase
    .from("items")
    .update({ image_path: imagePath })
    .eq("id", itemId);

  if (error) return { ok: false, message: error.message };
  revalidatePath("/items");
  return { ok: true };
}

// =============================================================================
// Append this to the bottom of src/server/actions/items.ts
// (createClient, revalidatePath are already imported at the top of that file)
// =============================================================================

export type DeleteItemResult = { ok: true } | { ok: false; message: string };

/**
 * Deletes a catalog item. inventory_units.item_id is ON DELETE RESTRICT, so
 * the database itself blocks this if any physical units still reference the
 * item — that FK violation (23503) is caught below and turned into a clear
 * message rather than a raw Postgres error. This is intentional: it stops a
 * barcoded, serialized physical piece from being silently orphaned or wiped
 * out as a side effect of deleting its catalog entry.
 */
export async function deleteItem(id: string): Promise<DeleteItemResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "You must be signed in." };

  // Grab the image path first so we can clean up storage after a successful delete.
  const { data: existing } = await supabase
    .from("items")
    .select("image_path")
    .eq("id", id)
    .maybeSingle();

  const { error } = await supabase.from("items").delete().eq("id", id);

  if (error) {
    if (error.code === "23503") {
      return {
        ok: false,
        message:
          "This item still has inventory units attached. Delete those units first, then remove the item.",
      };
    }
    if (error.code === "42501") {
      return { ok: false, message: "You don't have permission to delete items." };
    }
    return { ok: false, message: error.message };
  }

  if (existing?.image_path) {
    await supabase.storage.from("item-images").remove([existing.image_path as string]);
  }

  revalidatePath("/items");
  revalidatePath("/dashboard");
  return { ok: true };
}

export type UpdateItemResult =
  | { ok: true; id: string }
  | { ok: false; message: string };

/**
 * Updates an item's core fields and replaces its gemstone set, in one
 * transaction (update_item_with_gemstones, migration 0003). Mirrors
 * createItem's shape and error-handling so ItemForm can treat both the same.
 */
export async function updateItem(
  itemId: string,
  input: ItemParsed
): Promise<UpdateItemResult> {
  const parsed = itemSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Invalid item data. Please review the form." };
  }
  const data = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "You must be signed in." };

  const metalTypeId = await resolveMetalTypeId(supabase, data.metal_type);

  const p_item = {
    sku: data.sku,
    name: data.name,
    description: data.description ?? null,
    category: data.category ?? null,
    metal_type_id: metalTypeId,
    gross_weight: data.gross_weight ?? null,
    metal_weight: data.metal_weight ?? null,
    vendor_id: data.vendor_id ?? null,
    cost_price: data.cost_price ?? null,
    labor_cost: data.labor_cost ?? 0,
    retail_price: data.retail_price,
  };

  const p_gemstones = data.gemstones.map((g) => ({
    stone_type: g.stone_type,
    shape: g.shape ?? null,
    carat: g.carat ?? null,
    cut_grade: g.cut ?? null,
    clarity: g.clarity ?? null,
    color: g.color ?? null,
    quantity: g.quantity ?? 1,
    certificate: g.certificate ?? null,
  }));

  const { error } = await supabase.rpc("update_item_with_gemstones", {
    p_item_id: itemId,
    p_item,
    p_gemstones,
  });

  if (error) {
    // 23505 = unique_violation (duplicate SKU). 42501 = RLS denied.
    if (error.code === "23505") {
      return { ok: false, message: `SKU "${data.sku}" already exists.` };
    }
    if (error.code === "42501") {
      return { ok: false, message: "You don't have permission to edit items." };
    }
    return { ok: false, message: error.message };
  }

  revalidatePath("/items");
  revalidatePath(`/items/${itemId}`);
  revalidatePath(`/items/${itemId}/edit`);
  return { ok: true, id: itemId };
}

/**
 * Clears an item's photo: nulls image_path, then best-effort removes the
 * storage object. Split from setItemImage (which only ever attaches) so a
 * failed storage delete never blocks the row update the user asked for.
 */
export async function clearItemImage(
  itemId: string,
  imagePath: string
): Promise<{ ok: boolean; message?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "You must be signed in." };

  const { error } = await supabase
    .from("items")
    .update({ image_path: null })
    .eq("id", itemId);

  if (error) return { ok: false, message: error.message };

  if (imagePath) {
    await supabase.storage.from("item-images").remove([imagePath]);
  }

  revalidatePath("/items");
  revalidatePath(`/items/${itemId}`);
  return { ok: true };
}