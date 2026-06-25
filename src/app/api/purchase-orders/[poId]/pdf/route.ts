import { type NextRequest } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { createClient } from "@/lib/supabase/server";
import {
  buildPurchaseOrderDocument,
  type PoPdfData,
} from "@/components/purchase-orders/PurchaseOrderPdf";
import { PO_STATUS_LABELS } from "@/server/validators/purchaseOrder.schema";

export const runtime = "nodejs";

function one<T>(rel: T | T[] | null): T | null {
  return Array.isArray(rel) ? rel[0] ?? null : rel ?? null;
}

const fmtDate = (d: string | null) =>
  d ? new Date(d).toLocaleDateString("en-CA", { day: "2-digit", month: "short", year: "numeric" }) : "";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ poId: string }> }
) {
  const { poId } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("purchase_orders")
    .select(
      `
      po_number, status, order_date, req_receipt_date, carrier, currency,
      ship_to_name, ship_to_address, terms, notes, total,
      vendor:vendors ( name, address ),
      lines:purchase_order_items ( item_no, description, quantity, unit_cost, amount )
    `
    )
    .eq("id", poId)
    .single();

  if (error || !data) return new Response("Purchase order not found", { status: 404 });

  const vendor = one((data as { vendor: unknown }).vendor) as
    | { name?: string; address?: string }
    | null;

  const lines = (((data.lines as unknown[]) ?? []) as Record<string, unknown>[]).map((l) => ({
    itemNo: String(l.item_no ?? ""),
    description: String(l.description ?? ""),
    quantity: Number(l.quantity ?? 0),
    unitCost: Number(l.unit_cost ?? 0),
    amount: Number(l.amount ?? 0),
  }));

  const status = String(data.status);
  const pdfData: PoPdfData = {
    poNumber: String(data.po_number),
    orderDate: fmtDate(data.order_date as string),
    reqReceiptDate: fmtDate(data.req_receipt_date as string),
    carrier: (data.carrier as string) ?? "",
    status: PO_STATUS_LABELS[status as keyof typeof PO_STATUS_LABELS] ?? status,
    currency: (data.currency as string) ?? "CAD",
    vendor: vendor?.name
      ? { name: vendor.name, addressLines: vendor.address ? String(vendor.address).split("\n") : [] }
      : null,
    shipTo: data.ship_to_name
      ? {
          name: String(data.ship_to_name),
          addressLines: data.ship_to_address ? String(data.ship_to_address).split("\n") : [],
        }
      : null,
    terms: (data.terms as string) ?? "",
    notes: (data.notes as string) ?? null,
    lines,
    total: Number(data.total ?? 0),
  };

  const buffer = await renderToBuffer(buildPurchaseOrderDocument(pdfData));

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${pdfData.poNumber}.pdf"`,
    },
  });
}