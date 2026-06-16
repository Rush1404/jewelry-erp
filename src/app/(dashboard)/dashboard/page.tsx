import Link from "next/link";
import { Gem, Boxes, ScrollText, PackageCheck, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createClient();

  const [items, units, inStock, onMemo] = await Promise.all([
    supabase.from("items").select("*", { count: "exact", head: true }),
    supabase.from("inventory_units").select("*", { count: "exact", head: true }),
    supabase
      .from("inventory_units")
      .select("*", { count: "exact", head: true })
      .eq("status", "in_stock"),
    supabase
      .from("inventory_units")
      .select("*", { count: "exact", head: true })
      .eq("status", "on_memo"),
  ]);

  const cards = [
    { label: "Catalog Items", value: items.count ?? 0, icon: Gem },
    { label: "Total Units", value: units.count ?? 0, icon: Boxes },
    { label: "In Stock", value: inStock.count ?? 0, icon: PackageCheck },
    { label: "On Memo", value: onMemo.count ?? 0, icon: ScrollText },
  ];

  return (
    <div>
      <header className="mb-8 flex items-end justify-between">
        <div>
          <h1 className="font-serif text-2xl tracking-wide text-ink">Dashboard</h1>
          <p className="mt-1 text-sm text-ink-dim">Overview of catalog and stock.</p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/items/new"
            className="inline-flex h-10 items-center gap-2 rounded-none border border-base-600 bg-base-800 px-4 text-xs uppercase tracking-wider text-ink transition-colors hover:bg-base-700"
          >
            <Plus size={14} strokeWidth={1.75} /> Item
          </Link>
          <Link
            href="/inventory/new"
            className="inline-flex h-10 items-center gap-2 rounded-none border border-gold bg-gold px-4 text-xs uppercase tracking-wider text-base-900 transition-colors hover:bg-gold-bright"
          >
            <Plus size={14} strokeWidth={1.75} /> Stock
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map(({ label, value, icon: Icon }) => (
          <div key={label} className="border border-base-600 bg-base-800 p-5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-widest text-ink-faint">
                {label}
              </span>
              <Icon size={16} strokeWidth={1.5} className="text-gold-dim" />
            </div>
            <div className="mt-3 font-serif text-3xl tabular-nums text-ink">
              {value}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
