import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { VendorForm, type VendorInitial } from "@/components/vendors/VendorForm";

export default async function EditVendorPage({
  params,
}: {
  params: Promise<{ vendorId: string }>;
}) {
  const { vendorId } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("vendors")
    .select(
      "id, name, contact_name, email, phone, address, payment_terms, notes, is_active"
    )
    .eq("id", vendorId)
    .single();

  if (error || !data) notFound();

  const initial: VendorInitial = {
    id: data.id as string,
    name: data.name as string,
    contact_name: (data.contact_name as string) ?? null,
    email: (data.email as string) ?? null,
    phone: (data.phone as string) ?? null,
    address: (data.address as string) ?? null,
    payment_terms: (data.payment_terms as string) ?? null,
    notes: (data.notes as string) ?? null,
    is_active: Boolean(data.is_active),
  };

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-8">
        <Link
          href="/vendors"
          className="mb-4 inline-flex items-center gap-1 text-[11px] uppercase tracking-widest text-ink-faint transition-colors hover:text-ink-dim"
        >
          <ChevronLeft size={14} strokeWidth={1.5} />
          Vendors
        </Link>
        <h1 className="font-serif text-2xl tracking-wide text-ink">{initial.name}</h1>
        <p className="mt-1 text-sm text-ink-dim">Edit vendor details.</p>
      </header>
      <VendorForm initial={initial} />
    </div>
  );
}