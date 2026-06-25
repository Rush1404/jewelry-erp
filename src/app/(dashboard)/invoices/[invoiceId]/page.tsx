import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Download } from "lucide-react";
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

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ invoiceId: string }>;
}) {
  const { invoiceId } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("invoices")
    .select(
      `
      id, invoice_number, status, issue_date, due_date,
      subtotal, discount, tax_rate, tax_amount, total, amount_paid, notes,
      customer:customers ( full_name, email, phone ),
      lines:invoice_line_items ( id, description, unit_price, quantity, line_total )
    `
    )
    .eq("id", invoiceId)
    .single();

  if (error || !data) notFound();

  const customer = one((data as { customer: unknown }).customer) as
    | { full_name?: string; email?: string; phone?: string }
    | null;
  const lines = ((data.lines as unknown[]) ?? []) as {
    id: string;
    description: string;
    unit_price: number;
    quantity: number;
    line_total: number;
  }[];
  const status = data.status as string;
  const color = STATUS_COLOR[status] ?? "#8a8a92";

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-8">
        <Link
          href="/invoices"
          className="mb-4 inline-flex items-center gap-1 text-[11px] uppercase tracking-widest text-ink-faint transition-colors hover:text-ink-dim"
        >
          <ChevronLeft size={14} strokeWidth={1.5} />
          Invoices
        </Link>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="font-mono text-2xl tracking-wide text-ink">
              {data.invoice_number as string}
            </h1>
            <span
              className="inline-flex items-center rounded-none border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider"
              style={{ color, borderColor: `${color}55`, backgroundColor: `${color}14` }}
            >
              {status.replace(/_/g, " ")}
            </span>
          </div>
          <a
            href={`/api/invoices/${data.id}/pdf`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-2 rounded-none border border-base-600 bg-base-800 px-4 text-xs uppercase tracking-wider text-ink transition-colors hover:bg-base-700"
          >
            <Download size={14} strokeWidth={1.5} />
            PDF
          </a>
        </div>
        <p className="mt-1 text-sm text-ink-dim">
          {data.issue_date
            ? new Date(data.issue_date as string).toLocaleDateString("en-CA")
            : ""}
          {customer?.full_name ? ` · ${customer.full_name}` : " · Walk-in"}
        </p>
      </header>

      <div className="border border-base-600">
        <div className="grid grid-cols-[1fr_110px_60px_120px] gap-2 border-b border-base-600 bg-base-800 px-4 py-2 text-[10px] uppercase tracking-widest text-ink-faint">
          <span>Description</span>
          <span className="text-right">Unit Price</span>
          <span className="text-right">Qty</span>
          <span className="text-right">Total</span>
        </div>
        {lines.map((l) => (
          <div
            key={l.id}
            className="grid grid-cols-[1fr_110px_60px_120px] gap-2 border-b border-base-700 px-4 py-3 text-sm last:border-0"
          >
            <span className="text-ink">{l.description}</span>
            <span className="text-right tabular-nums text-ink-dim">
              {currency.format(l.unit_price)}
            </span>
            <span className="text-right tabular-nums text-ink-dim">{l.quantity}</span>
            <span className="text-right tabular-nums text-ink">
              {currency.format(l.line_total)}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-6 flex justify-end">
        <div className="w-72 space-y-2 text-sm">
          <Row label="Subtotal" value={currency.format(data.subtotal as number)} />
          {(data.discount as number) > 0 && (
            <Row label="Discount" value={`− ${currency.format(data.discount as number)}`} muted />
          )}
          <Row
            label={`Tax (${((data.tax_rate as number) * 100).toFixed(2)}%)`}
            value={currency.format(data.tax_amount as number)}
            muted
          />
          <div className="flex items-center justify-between border-t border-base-600 pt-3">
            <span className="text-[11px] uppercase tracking-widest text-ink-dim">Total</span>
            <span className="font-serif text-2xl tabular-nums text-gold">
              {currency.format(data.total as number)}
            </span>
          </div>
          {(data.amount_paid as number) > 0 && (
            <Row label="Amount Paid" value={currency.format(data.amount_paid as number)} muted />
          )}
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

function Row({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className={muted ? "text-ink-dim" : "text-ink"}>{label}</span>
      <span className={`tabular-nums ${muted ? "text-ink-dim" : "text-ink"}`}>{value}</span>
    </div>
  );
}