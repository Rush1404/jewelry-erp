import Link from "next/link";
import { Plus } from "lucide-react";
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

function StatusChip({ status }: { status: string }) {
  const color = STATUS_COLOR[status] ?? "#8a8a92";
  return (
    <span
      className="inline-flex items-center rounded-none border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider"
      style={{ color, borderColor: `${color}55`, backgroundColor: `${color}14` }}
    >
      {PO_STATUS_LABELS[status as keyof typeof PO_STATUS_LABELS] ?? status}
    </span>
  );
}

export default async function PurchaseOrdersPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("purchase_orders")
    .select("id, po_number, status, order_date, currency, total, vendor:vendors ( name )")
    .order("order_date", { ascending: false });

  const rows = data ?? [];

  return (
    <div>
      <header className="mb-8 flex items-end justify-between">
        <div>
          <h1 className="font-serif text-2xl tracking-wide text-ink">Purchase Orders</h1>
          <p className="mt-1 text-sm text-ink-dim">
            {rows.length} {rows.length === 1 ? "order" : "orders"}
          </p>
        </div>
        <Link
          href="/purchase-orders/new"
          className="inline-flex h-10 items-center gap-2 rounded-none border border-gold bg-gold px-5 text-sm uppercase tracking-wider text-base-900 transition-colors hover:bg-gold-bright"
        >
          <Plus size={15} strokeWidth={1.75} />
          New PO
        </Link>
      </header>

      {error ? (
        <div className="border border-danger/50 bg-danger/10 px-4 py-3 text-sm text-danger">
          Failed to load purchase orders: {error.message}
        </div>
      ) : rows.length === 0 ? (
        <div className="border border-dashed border-base-600 bg-base-800/40 px-4 py-16 text-center text-sm text-ink-faint">
          No purchase orders yet.{" "}
          <Link href="/purchase-orders/new" className="text-gold hover:text-gold-bright">
            Create your first PO
          </Link>
          .
        </div>
      ) : (
        <div className="border border-base-600">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-base-600 bg-base-800 text-left">
                {["PO #", "Vendor", "Date", "Status", "Total"].map((h) => (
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
              {rows.map((po) => {
                const vendor = one((po as { vendor: unknown }).vendor) as { name?: string } | null;
                const currency = (po.currency as string) ?? "CAD";
                return (
                  <tr
                    key={po.id as string}
                    className="border-b border-base-700 transition-colors last:border-0 hover:bg-base-800/60"
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/purchase-orders/${po.id}`}
                        className="font-mono text-xs text-gold-dim hover:text-gold"
                      >
                        {po.po_number as string}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-ink">{vendor?.name ?? "—"}</td>
                    <td className="px-4 py-3 text-ink-dim">
                      {po.order_date
                        ? new Date(po.order_date as string).toLocaleDateString("en-CA")
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <StatusChip status={po.status as string} />
                    </td>
                    <td className="px-4 py-3 tabular-nums text-ink">
                      {po.total != null
                        ? new Intl.NumberFormat("en-CA", { style: "currency", currency }).format(
                            po.total as number
                          )
                        : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}