"use client";

import { useFormContext } from "react-hook-form";
import type { InvoiceInput } from "@/server/validators/invoice.schema";
import { Input, Label } from "@/components/ui/Input";

const currency = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
});

export function TaxSummary() {
  const { register, watch } = useFormContext<InvoiceInput>();

  const lines = watch("line_items") ?? [];
  const subtotal = lines.reduce(
    (sum, l) => sum + (Number(l.unit_price) || 0) * (Number(l.quantity) || 0),
    0
  );
  const discount = Number(watch("discount")) || 0;
  const rate = Number(watch("tax_rate")) || 0;
  const taxable = Math.max(subtotal - discount, 0);
  const tax = +(taxable * rate).toFixed(2);
  const total = +(taxable + tax).toFixed(2);

  return (
    <div className="border border-base-600 bg-base-800/40 p-5">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="discount">Discount</Label>
          <Input id="discount" type="number" step="0.01" placeholder="0.00" {...register("discount")} />
        </div>
        <div>
          <Label htmlFor="tax_rate">Tax Rate</Label>
          <Input id="tax_rate" type="number" step="0.0001" {...register("tax_rate")} />
          <p className="mt-1 text-[10px] text-ink-faint">
            0.13 = 13% (Ontario HST)
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-2 border-t border-base-600 pt-4 text-sm">
        <Row label="Subtotal" value={currency.format(subtotal)} />
        {discount > 0 && (
          <Row label="Discount" value={`− ${currency.format(discount)}`} muted />
        )}
        <Row label={`Tax (${(rate * 100).toFixed(2)}%)`} value={currency.format(tax)} muted />
        <div className="flex items-center justify-between border-t border-base-600 pt-3">
          <span className="text-[11px] uppercase tracking-widest text-ink-dim">Total</span>
          <span className="font-serif text-2xl tabular-nums text-gold">
            {currency.format(total)}
          </span>
        </div>
      </div>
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