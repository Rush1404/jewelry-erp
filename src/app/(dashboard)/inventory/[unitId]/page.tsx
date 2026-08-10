import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/inventory/StatusBadge";
import { BarcodeLabel } from "@/components/inventory/BarcodeLabel";
import type { InventoryStatus } from "@/components/inventory/UnitTable";
import { deleteInventoryUnit } from "@/server/actions/inventory";
import { ConfirmDeleteButton } from "@/components/ui/ConfirmDeleteButton";

// Normalize a to-one relation that Supabase may type as object or array.
function one<T>(rel: T | T[] | null): T | null {
  return Array.isArray(rel) ? rel[0] ?? null : rel ?? null;
}

const currency = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
});

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="border-b border-base-700 py-3 last:border-0">
      <div className="text-[10px] uppercase tracking-widest text-ink-faint">{label}</div>
      <div className="mt-1 text-sm text-ink">{value}</div>
    </div>
  );
}

export default async function UnitDetailPage({
  params,
}: {
  params: Promise<{ unitId: string }>;
}) {
  const { unitId } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("inventory_units")
    .select(
      `
      id, barcode, status, location, serial_number,
      acquisition_cost, acquired_at, created_at,
      item:items (
        id, name, sku, retail_price,
        metal:metal_types ( name )
      )
    `
    )
    .eq("id", unitId)
    .single();

  if (error || !data) notFound();

  const item = one(data.item as unknown) as
    | { name?: string; sku?: string; retail_price?: number; metal?: unknown }
    | null;
  const metal = item ? (one(item.metal) as { name?: string } | null) : null;

  const itemName = item?.name ?? "Unknown item";
  const itemSku = item?.sku ?? "—";
  const metalName = metal?.name ?? null;
  const retailPrice = item?.retail_price ?? null;

  return (
    <div className="mx-auto max-w-4xl">
      <header className="mb-8">
        <Link
          href="/inventory"
          className="mb-4 inline-flex items-center gap-1 text-[11px] uppercase tracking-widest text-ink-faint transition-colors hover:text-ink-dim"
        >
          <ChevronLeft size={14} strokeWidth={1.5} />
          Inventory
        </Link>
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-serif text-2xl tracking-wide text-ink">{itemName}</h1>
              <StatusBadge status={data.status as InventoryStatus} />
            </div>
            <p className="mt-1 font-mono text-sm text-gold-dim">{data.barcode}</p>
          </div>
          <ConfirmDeleteButton
            variant="button"
            label="Delete Unit"
            redirectTo="/inventory"
            onDelete={deleteInventoryUnit.bind(null, unitId)}
          />
        </div>
      </header>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-[1fr_auto]">
        {/* Details */}
        <div className="border border-base-600 bg-base-800/40 px-5 py-2">
          <Detail label="SKU" value={itemSku} />
          <Detail label="Metal" value={metalName ?? "—"} />
          <Detail
            label="Retail Price"
            value={retailPrice != null ? currency.format(retailPrice) : "—"}
          />
          <Detail label="Location" value={data.location ?? "—"} />
          <Detail label="Serial Number" value={data.serial_number ?? "—"} />
          <Detail
            label="Acquisition Cost"
            value={
              data.acquisition_cost != null
                ? currency.format(data.acquisition_cost as number)
                : "—"
            }
          />
          <Detail
            label="Acquired"
            value={
              data.acquired_at
                ? new Date(data.acquired_at as string).toLocaleDateString("en-CA")
                : "—"
            }
          />
        </div>

        {/* Printable label */}
        <div>
          <h3 className="mb-3 text-[11px] uppercase tracking-widest text-ink-dim">
            Tag / Label
          </h3>
          <BarcodeLabel
            unitId={data.id as string}
            itemName={itemName}
            sku={itemSku}
            retailPrice={retailPrice}
            metalType={metalName}
          />
        </div>
      </div>
    </div>
  );
}
