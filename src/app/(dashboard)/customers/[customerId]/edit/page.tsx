import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { CustomerForm, type CustomerInitial } from "@/components/crm/CustomerForm";

export default async function EditCustomerPage({
  params,
}: {
  params: Promise<{ customerId: string }>;
}) {
  const { customerId } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("customers")
    .select(
      "id, full_name, email, phone, address, ring_size, preferences, birthday, notes"
    )
    .eq("id", customerId)
    .single();

  if (error || !data) notFound();

  const initial: CustomerInitial = {
    id: data.id as string,
    full_name: data.full_name as string,
    email: (data.email as string) ?? null,
    phone: (data.phone as string) ?? null,
    address: (data.address as string) ?? null,
    ring_size: (data.ring_size as number) ?? null,
    preferences: (data.preferences as string) ?? null,
    birthday: (data.birthday as string) ?? null,
    notes: (data.notes as string) ?? null,
  };

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-8">
        <Link
          href="/customers"
          className="mb-4 inline-flex items-center gap-1 text-[11px] uppercase tracking-widest text-ink-faint transition-colors hover:text-ink-dim"
        >
          <ChevronLeft size={14} strokeWidth={1.5} />
          Customers
        </Link>
        <h1 className="font-serif text-2xl tracking-wide text-ink">{initial.full_name}</h1>
        <p className="mt-1 text-sm text-ink-dim">Edit customer details.</p>
      </header>
      <CustomerForm initial={initial} />
    </div>
  );
}