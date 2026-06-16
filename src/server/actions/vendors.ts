"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { vendorSchema, type VendorParsed } from "@/server/validators/vendor.schema";

export type VendorActionResult =
  | { ok: true; id: string }
  | { ok: false; message: string };

function toRow(d: VendorParsed) {
  return {
    name: d.name,
    contact_name: d.contact_name ?? null,
    email: d.email ?? null,
    phone: d.phone ?? null,
    address: d.address ?? null,
    payment_terms: d.payment_terms ?? null,
    notes: d.notes ?? null,
    is_active: d.is_active,
  };
}

export async function createVendor(
  input: VendorParsed
): Promise<VendorActionResult> {
  const parsed = vendorSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Invalid vendor data." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "You must be signed in." };

  const { data, error } = await supabase
    .from("vendors")
    .insert({ ...toRow(parsed.data), created_by: user.id })
    .select("id")
    .single();

  if (error) {
    if (error.code === "42501")
      return { ok: false, message: "You don't have permission to add vendors." };
    return { ok: false, message: error.message };
  }

  revalidatePath("/vendors");
  return { ok: true, id: data.id as string };
}

export async function updateVendor(
  id: string,
  input: VendorParsed
): Promise<VendorActionResult> {
  const parsed = vendorSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Invalid vendor data." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("vendors")
    .update(toRow(parsed.data))
    .eq("id", id);

  if (error) {
    if (error.code === "42501")
      return { ok: false, message: "You don't have permission to edit vendors." };
    return { ok: false, message: error.message };
  }

  revalidatePath("/vendors");
  revalidatePath(`/vendors/${id}/edit`);
  return { ok: true, id };
}