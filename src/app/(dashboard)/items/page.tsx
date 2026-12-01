import Link from "next/link";
import { Plus, Boxes, Pencil } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { deleteItem } from "@/server/actions/items";
import { ConfirmDeleteButton } from "@/components/ui/ConfirmDeleteButton";
import { SearchBar } from "@/components/ui/SearchBar";

function one<T>(rel: T | T[] | null): T | null {
  return Array.isArray(rel) ? rel[0] ?? null : rel ?? null;
}

const currency = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
});

export default async function ItemsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const query = q.trim().toLowerCase();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("items")
    .select(
      `
      id, sku, name, description, category, retail_price,
      vendor:vendors ( name ),
      metal:metal_types ( name ),
      units:inventory_units ( count )
    `
    )
    .order("created_at", { ascending: false });

  const all = (data ?? []).map((it) => {
    const vendor = one((it as { vendor: unknown }).vendor) as { name?: string } | null;
    const metal = one((it as { metal: unknown }).metal) as { name?: string } | null;
    const unitsRel = one((it as { units: unknown }).units) as { count?: number } | null;
    return {
      id: it.id as string,
      sku: it.sku as string,
      name: it.name as string,
      category: (it.category as string) ?? null,
      metal: metal?.name ?? null,
      retail: (it.retail_price as number) ?? null,
      units: unitsRel?.count ?? 0,
      vendor: vendor?.name ?? null,
      description: (it.description as string) ?? null,
    };
  });

  // Match against any of the item's info, including vendor name.
  const rows = query
    ? all.filter((it) =>
        [it.sku, it.name, it.category, it.metal, it.vendor, it.description]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(query))
      )
    : all;

  return (
    <div>
      <header className="mb-8 flex items-end justify-between">
        <div>
          <h1 className="font-serif text-2xl tracking-wide text-ink">Catalog</h1>
          <p className="mt-1 text-sm text-ink-dim">
            {rows.length} {rows.length === 1 ? "item" : "items"}
          </p>
        </div>
        <Link
          href="/items/new"
          className="inline-flex h-10 items-center gap-2 rounded-none border border-gold bg-gold px-5 text-sm uppercase tracking-wider text-base-900 transition-colors hover:bg-gold-bright"
        >
          <Plus size={15} strokeWidth={1.75} />
          New Item
        </Link>
      </header>

      <div className="mb-6">
        <SearchBar placeholder="Search by vendor, name, SKU, category, metal…" />
      </div>

      {error ? (
        <div className="border border-danger/50 bg-danger/10 px-4 py-3 text-sm text-danger">
          Failed to load catalog: {error.message}
        </div>
      ) : rows.length === 0 && query ? (
        <div className="border border-dashed border-base-600 bg-base-800/40 px-4 py-16 text-center text-sm text-ink-faint">
          No items match “{q}”.
        </div>
      ) : rows.length === 0 ? (
        <div className="border border-dashed border-base-600 bg-base-800/40 px-4 py-16 text-center text-sm text-ink-faint">
          No items yet.{" "}
          <Link href="/items/new" className="text-gold hover:text-gold-bright">
            Create your first item
          </Link>
          .
        </div>
      ) : (
        <div className="border border-base-600">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-base-600 bg-base-800 text-left">
                {["SKU", "Name", "Vendor", "Metal", "Retail", "Units", ""].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-[10px] font-medium uppercase tracking-widest text-ink-faint"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((it) => (
                <tr
                  key={it.id}
                  className="border-b border-base-700 transition-colors last:border-0 hover:bg-base-800/60"
                >
                  <td className="px-4 py-3 font-mono text-xs text-gold-dim">{it.sku}</td>
                  <td className="px-4 py-3">
                    <Link href={`/items/${it.id}`} className="text-ink hover:text-gold">
                      {it.name}
                    </Link>
                    {it.category && (
                      <div className="text-[11px] text-ink-faint">{it.category}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-ink-dim">{it.vendor ?? "—"}</td>
                  <td className="px-4 py-3 text-ink-dim">{it.metal ?? "—"}</td>
                  <td className="px-4 py-3 tabular-nums text-ink">
                    {it.retail != null ? currency.format(it.retail) : "—"}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-ink-dim">{it.units}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-4">
                      <Link
                        href={`/items/${it.id}/edit`}
                        className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider text-ink-faint transition-colors hover:text-gold"
                      >
                        <Pencil size={13} strokeWidth={1.5} />
                        Edit
                      </Link>
                      <Link
                        href={`/inventory/new?item=${it.id}`}
                        className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider text-ink-faint transition-colors hover:text-gold"
                      >
                        <Boxes size={13} strokeWidth={1.5} />
                        Stock
                      </Link>
                      <ConfirmDeleteButton onDelete={deleteItem.bind(null, it.id)} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}