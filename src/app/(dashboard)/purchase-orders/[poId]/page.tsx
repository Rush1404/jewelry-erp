import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Download } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PO_STATUS_LABELS } from "@/server/validators/purchaseOrder.schema";

function one<T>(rel: T | T[] | null): T | null {
  return Array.isArray(rel) ? rel[0] ?? null : rel ?? null;
}

const STATUS_COLOR: Record<string, string> = {
  draft: "#8a8a92",
  on_order: "#6b8299",
  partial: "#b08a4a",
  received: "#5a8a6a",
  cancelled: "#b54a4a",
};

export default async function PurchaseOrderDetailPage({
  params,
}: {
  params: Promise<{ poId: string }>;
}) {
  const { poId } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("purchase_orders")
    .select(
      `
      id, po_number, status, order_date, req_receipt_date, carrier, currency,
      ship_to_name, terms, notes, subtotal, total,
      vendor:vendors ( name ),
      lines:purchase_order_items ( id, item_no, description, quantity, unit_cost, amount )
    `
    )
    .eq("id", poId)
    .single();

  if (error || !data) notFound();

  const vendor = one((data as { vendor: unknown }).vendor) as { name?: string } | null;
  const lines = ((data.lines as unknown[]) ?? []) as {
    id: string;
    item_no: string | null;
    description: string;
    quantity: number;
    unit_cost: number;
    amount: number;
  }[];
  const status = data.status as string;
  const color = STATUS_COLOR[status] ?? "#8a8a92";
  const currency = (data.currency as string) ?? "CAD";
  const fmt = (n: number) =>
    new Intl.NumberFormat("en-CA", { style: "currency", currency }).format(n || 0);

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-8">
        <Link
          href="/purchase-orders"
          className="mb-4 inline-flex items-center gap-1 text-[11px] uppercase tracking-widest text-ink-faint transition-colors hover:text-ink-dim"
        >
          <ChevronLeft size={14} strokeWidth={1.5} />
          Purchase Orders
        </Link>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="font-mono text-2xl tracking-wide text-ink">
              {data.po_number as string}
            </h1>
            <span
              className="inline-flex items-center rounded-none border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider"
              style={{ color, borderColor: `${color}55`, backgroundColor: `${color}14` }}
            >
              {PO_STATUS_LABELS[status as keyof typeof PO_STATUS_LABELS] ?? status}
            </span>
          </div>
          <a
            href={`/api/purchase-orders/${data.id}/pdf`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-2 rounded-none border border-base-600 bg-base-800 px-4 text-xs uppercase tracking-wider text-ink transition-colors hover:bg-base-700"
          >
            <Download size={14} strokeWidth={1.5} />
            PDF
          </a>
        </div>
        <p className="mt-1 text-sm text-ink-dim">
          {vendor?.name ?? "—"}
          {data.order_date
            ? ` · ${new Date(data.order_date as string).toLocaleDateString("en-CA")}`
            : ""}
        </p>
      </header>

      <div className="border border-base-600">
        <div className="grid grid-cols-[80px_1fr_70px_110px_110px] gap-2 border-b border-base-600 bg-base-800 px-4 py-2 text-[10px] uppercase tracking-widest text-ink-faint">
          <span>Item no.</span>
          <span>Description</span>
          <span className="text-right">Qty</span>
          <span className="text-right">Unit Cost</span>
          <span className="text-right">Amount</span>
        </div>
        {lines.map((l) => (
          <div
            key={l.id}
            className="grid grid-cols-[80px_1fr_70px_110px_110px] gap-2 border-b border-base-700 px-4 py-3 text-sm last:border-0"
          >
            <span className="font-mono text-xs text-ink-dim">{l.item_no ?? "—"}</span>
            <span className="text-ink">{l.description}</span>
            <span className="text-right tabular-nums text-ink-dim">{l.quantity}</span>
            <span className="text-right tabular-nums text-ink-dim">{fmt(l.unit_cost)}</span>
            <span className="text-right tabular-nums text-ink">{fmt(l.amount)}</span>
          </div>
        ))}
      </div>

      <div className="mt-6 flex justify-end">
        <div className="flex w-72 items-center justify-between border-t border-base-600 pt-3">
          <span className="text-[11px] uppercase tracking-widest text-ink-dim">Total</span>
          <span className="font-serif text-2xl tabular-nums text-gold">
            {fmt(data.total as number)} <span className="text-sm text-ink-dim">{currency}</span>
          </span>
        </div>
      </div>

      {data.notes ? (
        <div className="mt-8 border border-base-700 bg-base-800/40 px-4 py-3 text-sm text-ink-dim">
          {data.notes as string}
        </div>
      ) : null}
    </div>
  );
}