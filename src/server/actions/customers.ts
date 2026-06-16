"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  customerSchema,
  type CustomerParsed,
} from "@/server/validators/customer.schema";

export type CustomerActionResult =
  | { ok: true; id: string }
  | { ok: false; message: string };

function toRow(d: CustomerParsed) {
  return {
    full_name: d.full_name,
    email: d.email ?? null,
    phone: d.phone ?? null,
    address: d.address ?? null,
    ring_size: d.ring_size ?? null,
    preferences: d.preferences ?? null,
    birthday: d.birthday ?? null,
    notes: d.notes ?? null,
  };
}

export async function createCustomer(
  input: CustomerParsed
): Promise<CustomerActionResult> {
  const parsed = customerSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Invalid customer data." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "You must be signed in." };

  const { data, error } = await supabase
    .from("customers")
    .insert({ ...toRow(parsed.data), created_by: user.id })
    .select("id")
    .single();

  if (error) {
    if (error.code === "42501")
      return { ok: false, message: "You don't have permission to add customers." };
    return { ok: false, message: error.message };
  }

  revalidatePath("/customers");
  return { ok: true, id: data.id as string };
}

export async function updateCustomer(
  id: string,
  input: CustomerParsed
): Promise<CustomerActionResult> {
  const parsed = customerSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Invalid customer data." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("customers")
    .update(toRow(parsed.data))
    .eq("id", id);

  if (error) {
    if (error.code === "42501")
      return { ok: false, message: "You don't have permission to edit customers." };
    return { ok: false, message: error.message };
  }

  revalidatePath("/customers");
  revalidatePath(`/customers/${id}/edit`);
  return { ok: true, id };
}