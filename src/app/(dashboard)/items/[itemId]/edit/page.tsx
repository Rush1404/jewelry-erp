import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ItemForm, type ItemInitial } from "@/components/items/ItemForm";

function one<T>(rel: T | T[] | null): T | null {
  return Array.isArray(rel) ? rel[0] ?? null : rel ?? null;
}

export default async function EditItemPage({
  params,
}: {
  params: Promise<{ itemId: string }>;
}) {
  const { itemId } = await params;
  const supabase = await createClient();

  const [{ data, error }, { data: vendors }] = await Promise.all([
    supabase
      .from("items")
      .select(
        `
        id, sku, name, description, category, vendor_id,
        gross_weight, metal_weight, cost_price, labor_cost, retail_price,
        image_path,
        metal:metal_types ( name ),
        gemstones ( stone_type, shape, carat, cut_grade, clarity, color, quantity, certificate )
      `
      )
      .eq("id", itemId)
      .single(),
    supabase.from("vendors").select("id, name").eq("is_active", true).order("name"),
  ]);

  if (error || !data) notFound();

  const metal = one((data as { metal: unknown }).metal) as { name?: string } | null;

  // Signed URL for the private image (if any) — same pattern as the detail page.
  let imageUrl: string | null = null;
  if (data.image_path) {
    const { data: signed } = await supabase.storage
      .from("item-images")
      .createSignedUrl(data.image_path as string, 3600);
    imageUrl = signed?.signedUrl ?? null;
  }

  const initial: ItemInitial = {
    id: data.id as string,
    sku: data.sku as string,
    name: data.name as string,
    description: (data.description as string) ?? null,
    category: (data.category as string) ?? null,
    metal_type: metal?.name ?? null,
    gross_weight: (data.gross_weight as number) ?? null,
    metal_weight: (data.metal_weight as number) ?? null,
    vendor_id: (data.vendor_id as string) ?? null,
    cost_price: (data.cost_price as number) ?? null,
    labor_cost: (data.labor_cost as number) ?? null,
    retail_price: (data.retail_price as number) ?? null,
    image_path: (data.image_path as string) ?? null,
    imageUrl,
    gemstones: ((data.gemstones as unknown[]) ?? []) as ItemInitial["gemstones"],
  };

  return (
    <div className="mx-auto max-w-4xl">
      <header className="mb-8">
        <Link
          href={`/items/${itemId}`}
          className="mb-4 inline-flex items-center gap-1 text-[11px] uppercase tracking-widest text-ink-faint transition-colors hover:text-ink-dim"
        >
          <ChevronLeft size={14} strokeWidth={1.5} />
          {initial.name}
        </Link>
        <h1 className="font-serif text-2xl tracking-wide text-ink">Edit Item</h1>
        <p className="mt-1 text-sm text-ink-dim">
          Update catalog details, pricing, and gemstones for {initial.sku}.
        </p>
      </header>

      <ItemForm vendors={vendors ?? []} initial={initial} />
    </div>
  );
}