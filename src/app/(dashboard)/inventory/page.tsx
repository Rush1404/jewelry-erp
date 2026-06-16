import Link from "next/link";
import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { UnitTable, type UnitRow, type InventoryStatus } from "@/components/inventory/UnitTable";

// Supabase nested selects can type a to-one relation as object or array
// depending on inference; normalize to a single record.
function one<T>(rel: T | T[] | null): T | null {
  if (Array.isArray(rel)) return rel[0] ?? null;
  return rel ?? null;
}

export default async function InventoryPage() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("inventory_units")
    .select(
      `
      id, barcode, status, location, created_at,
      item:items (
        name, sku, retail_price,
        metal:metal_types ( name )
      )
    `
    )
    .order("created_at", { ascending: false });

  const rows: UnitRow[] = (data ?? []).map((u) => {
    const item = one(u.item as unknown);
    const metal = item ? one((item as { metal: unknown }).metal) : null;
    return {
      id: u.id as string,
      barcode: u.barcode as string,
      status: u.status as InventoryStatus,
      location: (u.location as string) ?? null,
      itemName: (item as { name?: string })?.name ?? "—",
      itemSku: (item as { sku?: string })?.sku ?? "—",
      metal: (metal as { name?: string })?.name ?? null,
      retailPrice: (item as { retail_price?: number })?.retail_price ?? null,
    };
  });

  return (
    <div>
      <header className="mb-8 flex items-end justify-between">
        <div>
          <h1 className="font-serif text-2xl tracking-wide text-ink">Inventory</h1>
          <p className="mt-1 text-sm text-ink-dim">
            {rows.length} {rows.length === 1 ? "unit" : "units"} tracked
          </p>
        </div>
        <Link
          href="/items"
          className="inline-flex h-10 items-center gap-2 rounded-none border border-base-600 bg-base-800 px-5 text-sm uppercase tracking-wider text-ink transition-colors hover:bg-base-700 hover:border-base-500"
        >
          <Plus size={15} strokeWidth={1.75} />
          Add from Catalog
        </Link>
      </header>

      {error ? (
        <div className="border border-danger/50 bg-danger/10 px-4 py-3 text-sm text-danger">
          Failed to load inventory: {error.message}
        </div>
      ) : (
        <UnitTable rows={rows} />
      )}
    </div>
  );
}
