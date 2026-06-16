import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ItemForm } from "@/components/items/ItemForm";

/**
 * Server component: fetches the dropdown data (metal types, vendors) on the
 * server and passes it into the client form. Keeps the form free of its own
 * data-loading and lets RLS run against the logged-in user's session.
 */
export default async function NewItemPage() {
  const supabase = await createClient();

  const [{ data: metalTypes }, { data: vendors }] = await Promise.all([
    supabase.from("metal_types").select("id, name").eq("is_active", true).order("name"),
    supabase.from("vendors").select("id, name").eq("is_active", true).order("name"),
  ]);

  return (
    <div className="mx-auto max-w-4xl">
      <header className="mb-8">
        <Link
          href="/items"
          className="mb-4 inline-flex items-center gap-1 text-[11px] uppercase tracking-widest text-ink-faint transition-colors hover:text-ink-dim"
        >
          <ChevronLeft size={14} strokeWidth={1.5} />
          Items
        </Link>
        <h1 className="font-serif text-2xl tracking-wide text-ink">New Item</h1>
        <p className="mt-1 text-sm text-ink-dim">
          Define a catalog piece and its gemstones. Physical units &amp; barcodes
          come next, in Inventory.
        </p>
      </header>

      <ItemForm metalTypes={metalTypes ?? []} vendors={vendors ?? []} />
    </div>
  );
}
