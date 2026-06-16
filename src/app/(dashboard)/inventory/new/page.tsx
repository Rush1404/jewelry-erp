import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { AddUnitsForm } from "@/components/inventory/AddUnitsForm";

export default async function NewInventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ item?: string }>;
}) {
  const { item: preselectedItemId } = await searchParams;
  const supabase = await createClient();

  const [{ data: items }, { data: vendors }] = await Promise.all([
    supabase.from("items").select("id, name, sku").eq("is_active", true).order("name"),
    supabase.from("vendors").select("id, name").eq("is_active", true).order("name"),
  ]);

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-8">
        <Link
          href="/inventory"
          className="mb-4 inline-flex items-center gap-1 text-[11px] uppercase tracking-widest text-ink-faint transition-colors hover:text-ink-dim"
        >
          <ChevronLeft size={14} strokeWidth={1.5} />
          Inventory
        </Link>
        <h1 className="font-serif text-2xl tracking-wide text-ink">Add to Inventory</h1>
        <p className="mt-1 text-sm text-ink-dim">
          Turn a catalog item into one or more barcoded physical units.
        </p>
      </header>

      {items && items.length > 0 ? (
        <AddUnitsForm
          items={items}
          vendors={vendors ?? []}
          preselectedItemId={preselectedItemId}
        />
      ) : (
        <div className="border border-dashed border-base-600 bg-base-800/40 px-4 py-12 text-center text-sm text-ink-faint">
          No catalog items yet.{" "}
          <Link href="/items/new" className="text-gold hover:text-gold-bright">
            Create an item first
          </Link>
          .
        </div>
      )}
    </div>
  );
}
