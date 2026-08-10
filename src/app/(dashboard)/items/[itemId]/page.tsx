import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Boxes } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/inventory/StatusBadge";
import type { InventoryStatus } from "@/components/inventory/UnitTable";
import { deleteItem } from "@/server/actions/items";
import { ConfirmDeleteButton } from "@/components/ui/ConfirmDeleteButton";

function one<T>(rel: T | T[] | null): T | null {
  return Array.isArray(rel) ? rel[0] ?? null : rel ?? null;
}

const currency = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
});

const grams = (n: number | null) => (n != null ? `${n} g` : "—");

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="border-b border-base-700 py-3 last:border-0">
      <div className="text-[10px] uppercase tracking-widest text-ink-faint">{label}</div>
      <div className="mt-1 text-sm text-ink">{value}</div>
    </div>
  );
}

export default async function ItemDetailPage({
  params,
}: {
  params: Promise<{ itemId: string }>;
}) {
  const { itemId } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("items")
    .select(
      `
      id, sku, name, description, category, gross_weight, metal_weight,
      cost_price, labor_cost, retail_price, image_path, is_active,
      metal:metal_types ( name ),
      vendor:vendors ( id, name ),
      gemstones:gemstones ( id, stone_type, shape, carat, cut_grade, clarity, color, quantity, certificate ),
      units:inventory_units ( id, barcode, status, location )
    `
    )
    .eq("id", itemId)
    .single();

  if (error || !data) notFound();

  const metal = one((data as { metal: unknown }).metal) as { name?: string } | null;
  const vendor = one((data as { vendor: unknown }).vendor) as { id?: string; name?: string } | null;
  const gemstones = ((data.gemstones as unknown[]) ?? []) as {
    id: string;
    stone_type: string;
    shape: string | null;
    carat: number | null;
    cut_grade: string | null;
    clarity: string | null;
    color: string | null;
    quantity: number | null;
    certificate: string | null;
  }[];
  const units = ((data.units as unknown[]) ?? []) as {
    id: string;
    barcode: string;
    status: InventoryStatus;
    location: string | null;
  }[];

  // Signed URL for the private image (if any).
  let imageUrl: string | null = null;
  if (data.image_path) {
    const { data: signed } = await supabase.storage
      .from("item-images")
      .createSignedUrl(data.image_path as string, 3600);
    imageUrl = signed?.signedUrl ?? null;
  }

  return (
    <div className="mx-auto max-w-4xl">
      <header className="mb-8">
        <Link
          href="/items"
          className="mb-4 inline-flex items-center gap-1 text-[11px] uppercase tracking-widest text-ink-faint transition-colors hover:text-ink-dim"
        >
          <ChevronLeft size={14} strokeWidth={1.5} />
          Catalog
        </Link>
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-serif text-2xl tracking-wide text-ink">{data.name as string}</h1>
              {!data.is_active && (
                <span className="text-[10px] uppercase tracking-wider text-ink-faint">inactive</span>
              )}
            </div>
            <p className="mt-1 font-mono text-sm text-gold-dim">
              {data.sku as string}
              {data.category ? ` · ${data.category as string}` : ""}
            </p>
          </div>
          <div className="flex items-start gap-3">
            <Link
              href={`/inventory/new?item=${data.id}`}
              className="inline-flex h-10 items-center gap-2 rounded-none border border-gold bg-gold px-4 text-xs uppercase tracking-wider text-base-900 transition-colors hover:bg-gold-bright"
            >
              <Boxes size={14} strokeWidth={1.75} />
              Stock
            </Link>
            <ConfirmDeleteButton
              variant="button"
              label="Delete Item"
              redirectTo="/items"
              onDelete={deleteItem.bind(null, itemId)}
            />
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-[220px_1fr]">
        {/* Image */}
        <div>
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl}
              alt={data.name as string}
              className="w-full border border-base-600 object-cover"
            />
          ) : (
            <div className="flex aspect-square w-full items-center justify-center border border-dashed border-base-600 bg-base-800/40 text-xs text-ink-faint">
              No image
            </div>
          )}
        </div>

        {/* Core details */}
        <div className="border border-base-600 bg-base-800/40 px-5 py-2">
          <Detail label="Metal Type" value={metal?.name ?? "—"} />
          <Detail label="Gross Weight" value={grams(data.gross_weight as number)} />
          <Detail label="Metal Weight" value={grams(data.metal_weight as number)} />
          <Detail
            label="Vendor"
            value={
              vendor?.name ? (
                <Link href={`/vendors/${vendor.id}/edit`} className="text-ink hover:text-gold">
                  {vendor.name}
                </Link>
              ) : (
                "—"
              )
            }
          />
          <Detail
            label="Cost / Labor"
            value={`${data.cost_price != null ? currency.format(data.cost_price as number) : "—"} / ${
              data.labor_cost != null ? currency.format(data.labor_cost as number) : "—"
            }`}
          />
          <Detail label="Retail Price" value={currency.format((data.retail_price as number) ?? 0)} />
          {data.description ? (
            <Detail label="Description" value={data.description as string} />
          ) : null}
        </div>
      </div>

      {/* Gemstones */}
      <h3 className="mb-3 mt-10 text-[11px] uppercase tracking-widest text-ink-dim">
        Gemstones {gemstones.length > 0 && <span className="text-ink-faint">({gemstones.length})</span>}
      </h3>
      {gemstones.length === 0 ? (
        <div className="border border-dashed border-base-600 bg-base-800/40 px-4 py-6 text-center text-xs text-ink-faint">
          No gemstones recorded.
        </div>
      ) : (
        <div className="border border-base-600">
          <div className="grid grid-cols-[1fr_70px_70px_70px_70px_60px_1fr] gap-2 border-b border-base-600 bg-base-800 px-4 py-2 text-[10px] uppercase tracking-widest text-ink-faint">
            <span>Type</span>
            <span>Carat</span>
            <span>Shape</span>
            <span>Cut</span>
            <span>Clarity</span>
            <span>Color</span>
            <span>Certificate</span>
          </div>
          {gemstones.map((g) => (
            <div
              key={g.id}
              className="grid grid-cols-[1fr_70px_70px_70px_70px_60px_1fr] gap-2 border-b border-base-700 px-4 py-3 text-sm last:border-0"
            >
              <span className="text-ink">
                {g.stone_type}
                {g.quantity && g.quantity > 1 ? (
                  <span className="text-ink-faint"> ×{g.quantity}</span>
                ) : null}
              </span>
              <span className="tabular-nums text-ink-dim">{g.carat ?? "—"}</span>
              <span className="text-ink-dim">{g.shape ?? "—"}</span>
              <span className="text-ink-dim">{g.cut_grade ?? "—"}</span>
              <span className="text-ink-dim">{g.clarity ?? "—"}</span>
              <span className="text-ink-dim">{g.color ?? "—"}</span>
              <span className="truncate text-ink-dim">{g.certificate ?? "—"}</span>
            </div>
          ))}
        </div>
      )}

      {/* Units */}
      <h3 className="mb-3 mt-10 text-[11px] uppercase tracking-widest text-ink-dim">
        Inventory Units {units.length > 0 && <span className="text-ink-faint">({units.length})</span>}
      </h3>
      {units.length === 0 ? (
        <div className="border border-dashed border-base-600 bg-base-800/40 px-4 py-6 text-center text-xs text-ink-faint">
          No units stocked.{" "}
          <Link href={`/inventory/new?item=${data.id}`} className="text-gold hover:text-gold-bright">
            Add to inventory
          </Link>
          .
        </div>
      ) : (
        <div className="border border-base-600">
          {units.map((u) => (
            <div
              key={u.id}
              className="flex items-center justify-between border-b border-base-700 px-4 py-3 text-sm last:border-0"
            >
              <Link href={`/inventory/${u.id}`} className="font-mono text-xs text-gold-dim hover:text-gold">
                {u.barcode}
              </Link>
              <div className="flex items-center gap-4">
                <span className="text-ink-dim">{u.location ?? "—"}</span>
                <StatusBadge status={u.status} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}