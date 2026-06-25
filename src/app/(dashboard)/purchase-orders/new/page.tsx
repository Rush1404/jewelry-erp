import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PurchaseOrderForm } from "@/components/purchase-orders/PurchaseOrderForm";

export default async function NewPurchaseOrderPage() {
  const supabase = await createClient();
  const { data: vendors } = await supabase
    .from("vendors")
    .select("id, name")
    .eq("is_active", true)
    .order("name");

  return (
    <div className="mx-auto max-w-4xl">
      <header className="mb-8">
        <Link
          href="/purchase-orders"
          className="mb-4 inline-flex items-center gap-1 text-[11px] uppercase tracking-widest text-ink-faint transition-colors hover:text-ink-dim"
        >
          <ChevronLeft size={14} strokeWidth={1.5} />
          Purchase Orders
        </Link>
        <h1 className="font-serif text-2xl tracking-wide text-ink">New Purchase Order</h1>
        <p className="mt-1 text-sm text-ink-dim">Order goods from a vendor. Exports to PDF.</p>
      </header>

      <PurchaseOrderForm vendors={vendors ?? []} />
    </div>
  );
}