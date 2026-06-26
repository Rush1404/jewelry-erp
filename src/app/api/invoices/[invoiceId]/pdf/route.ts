import { type NextRequest } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { createClient } from "@/lib/supabase/server";
import { buildInvoiceDocument, type InvoicePdfData } from "@/components/invoices/InvoicePdf";

export const runtime = "nodejs";

function one<T>(rel: T | T[] | null): T | null {
  return Array.isArray(rel) ? rel[0] ?? null : rel ?? null;
}

// Build the non-blank detail lines for a sold piece, pulled from its item.
function buildMeta(item: Record<string, unknown> | null): string[] {
  if (!item) return [];
  const meta: string[] = [];

  if (item.description) meta.push(String(item.description));

  const metal = one(item.metal as unknown) as { name?: string } | null;
  const vendor = one(item.vendor as unknown) as { name?: string } | null;

  const attrs: string[] = [];
  if (metal?.name) attrs.push(metal.name);
  if (item.gross_weight != null) attrs.push(`Gross ${item.gross_weight} g`);
  if (item.metal_weight != null) attrs.push(`Metal ${item.metal_weight} g`);
  if (vendor?.name) attrs.push(`Vendor: ${vendor.name}`);
  if (attrs.length) meta.push(attrs.join("  ·  "));

  const gemstones = ((item.gemstones as unknown[]) ?? []) as Record<string, unknown>[];
  for (const g of gemstones) {
    const parts: string[] = [String(g.stone_type ?? "")];
    if (g.carat != null) parts.push(`${g.carat}ct`);
    if (g.shape) parts.push(String(g.shape));
    if (g.cut_grade) parts.push(String(g.cut_grade));
    if (g.clarity) parts.push(String(g.clarity));
    if (g.color) parts.push(String(g.color));
    if (g.certificate) parts.push(String(g.certificate));
    let line = parts.filter(Boolean).join("  ·  ");
    if (g.quantity != null && Number(g.quantity) > 1) line += `  (×${g.quantity})`;
    if (line) meta.push(line);
  }

  return meta;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ invoiceId: string }> }
) {
  const { invoiceId } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("invoices")
    .select(
      `
      invoice_number, issue_date, subtotal, discount, tax_rate, tax_amount,
      total, amount_paid, notes,
      customer:customers ( full_name, address ),
      lines:invoice_line_items (
        description, unit_price, quantity, line_total,
        item:items (
          sku, description, gross_weight, metal_weight,
          metal:metal_types ( name ),
          vendor:vendors ( name ),
          gemstones:gemstones ( stone_type, shape, carat, cut_grade, clarity, color, quantity, certificate )
        )
      )
    `
    )
    .eq("id", invoiceId)
    .single();

  if (error || !data) return new Response("Invoice not found", { status: 404 });

  const customer = one((data as { customer: unknown }).customer) as
    | { full_name?: string; address?: string }
    | null;

  const lines = (((data.lines as unknown[]) ?? []) as Record<string, unknown>[]).map((l) => {
    const item = one(l.item as unknown) as Record<string, unknown> | null;
    return {
      itemNo: (item?.sku as string) ?? "",
      description: String(l.description ?? ""),
      meta: buildMeta(item),
      unitPrice: Number(l.unit_price ?? 0),
      quantity: Number(l.quantity ?? 0),
      amount: Number(l.line_total ?? 0),
    };
  });

  const pdfData: InvoicePdfData = {
    invoiceNumber: String(data.invoice_number),
    issueDate: data.issue_date
      ? new Date(data.issue_date as string).toLocaleDateString("en-CA", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "",
    currency: "CAD",
    customer: customer?.full_name
      ? {
          name: customer.full_name,
          addressLines: customer.address ? String(customer.address).split("\n") : [],
        }
      : null,
    lines,
    subtotal: Number(data.subtotal ?? 0),
    discount: Number(data.discount ?? 0),
    taxRate: Number(data.tax_rate ?? 0),
    taxAmount: Number(data.tax_amount ?? 0),
    total: Number(data.total ?? 0),
    amountPaid: Number(data.amount_paid ?? 0),
    notes: (data.notes as string) ?? null,
  };

  const buffer = await renderToBuffer(buildInvoiceDocument(pdfData));

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${pdfData.invoiceNumber}.pdf"`,
    },
  });
}