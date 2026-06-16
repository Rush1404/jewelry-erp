import Link from "next/link";
import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

function one<T>(rel: T | T[] | null): T | null {
  return Array.isArray(rel) ? rel[0] ?? null : rel ?? null;
}

const currency = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
});

const STATUS_COLOR: Record<string, string> = {
  draft: "#8a8a92",
  issued: "#6b8299",
  paid: "#5a8a6a",
  partially_paid: "#b08a4a",
  void: "#b54a4a",
};

function StatusChip({ status }: { status: string }) {
  const color = STATUS_COLOR[status] ?? "#8a8a92";
  return (
    <span
      className="inline-flex items-center rounded-none border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider"
      style={{ color, borderColor: `${color}55`, backgroundColor: `${color}14` }}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
}

export default async function InvoicesPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("invoices")
    .select(
      "id, invoice_number, status, issue_date, total, customer:customers ( full_name )"
    )
    .order("issue_date", { ascending: false });

  const rows = data ?? [];

  return (
    <div>
      <header className="mb-8 flex items-end justify-between">
        <div>
          <h1 className="font-serif text-2xl tracking-wide text-ink">Invoices</h1>
          <p className="mt-1 text-sm text-ink-dim">
            {rows.length} {rows.length === 1 ? "invoice" : "invoices"}
          </p>
        </div>
        <Link
          href="/invoices/new"
          className="inline-flex h-10 items-center gap-2 rounded-none border border-gold bg-gold px-5 text-sm uppercase tracking-wider text-base-900 transition-colors hover:bg-gold-bright"
        >
          <Plus size={15} strokeWidth={1.75} />
          New Invoice
        </Link>
      </header>

      {error ? (
        <div className="border border-danger/50 bg-danger/10 px-4 py-3 text-sm text-danger">
          Failed to load invoices: {error.message}
        </div>
      ) : rows.length === 0 ? (
        <div className="border border-dashed border-base-600 bg-base-800/40 px-4 py-16 text-center text-sm text-ink-faint">
          No invoices yet.{" "}
          <Link href="/invoices/new" className="text-gold hover:text-gold-bright">
            Create your first invoice
          </Link>
          .
        </div>
      ) : (
        <div className="border border-base-600">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-base-600 bg-base-800 text-left">
                {["Invoice #", "Customer", "Date", "Status", "Total"].map((h) => (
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
              {rows.map((inv) => {
                const customer = one((inv as { customer: unknown }).customer) as
                  | { full_name?: string }
                  | null;
                return (
                  <tr
                    key={inv.id as string}
                    className="border-b border-base-700 transition-colors last:border-0 hover:bg-base-800/60"
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/invoices/${inv.id}`}
                        className="font-mono text-xs text-gold-dim hover:text-gold"
                      >
                        {inv.invoice_number as string}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-ink">{customer?.full_name ?? "Walk-in"}</td>
                    <td className="px-4 py-3 text-ink-dim">
                      {inv.issue_date
                        ? new Date(inv.issue_date as string).toLocaleDateString("en-CA")
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <StatusChip status={inv.status as string} />
                    </td>
                    <td className="px-4 py-3 tabular-nums text-ink">
                      {inv.total != null ? currency.format(inv.total as number) : "—"}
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