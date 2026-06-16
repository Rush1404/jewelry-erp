import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { InvoiceForm } from "@/components/invoices/InvoiceForm";

export default async function NewInvoicePage() {
  const supabase = await createClient();
  const { data: customers } = await supabase
    .from("customers")
    .select("id, full_name")
    .order("full_name");

  return (
    <div className="mx-auto max-w-4xl">
      <header className="mb-8">
        <Link
          href="/invoices"
          className="mb-4 inline-flex items-center gap-1 text-[11px] uppercase tracking-widest text-ink-faint transition-colors hover:text-ink-dim"
        >
          <ChevronLeft size={14} strokeWidth={1.5} />
          Invoices
        </Link>
        <h1 className="font-serif text-2xl tracking-wide text-ink">New Invoice</h1>
        <p className="mt-1 text-sm text-ink-dim">
          Scan pieces to add them, set tax, and issue the sale.
        </p>
      </header>

      <InvoiceForm customers={customers ?? []} />
    </div>
  );
}