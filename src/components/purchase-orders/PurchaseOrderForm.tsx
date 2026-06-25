"use client";

import { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, AlertTriangle, Plus, Trash2 } from "lucide-react";
import {
  purchaseOrderSchema,
  PO_STATUSES,
  PO_STATUS_LABELS,
  CURRENCIES,
  type PurchaseOrderInput,
  type PurchaseOrderParsed,
} from "@/server/validators/purchaseOrder.schema";
import { createPurchaseOrder } from "@/server/actions/purchaseOrders";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Select, Label, FieldError } from "@/components/ui/Input";

export function PurchaseOrderForm({
  vendors,
}: {
  vendors: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<PurchaseOrderInput, unknown, PurchaseOrderParsed>({
    resolver: zodResolver(purchaseOrderSchema),
    defaultValues: {
      vendor_id: "",
      status: "on_order",
      order_date: new Date().toISOString().slice(0, 10),
      req_receipt_date: "",
      carrier: "",
      currency: "CAD",
      ship_to_name: "",
      ship_to_address: "",
      terms: "Payable on Receipt",
      notes: "",
      line_items: [{ item_no: "", description: "", quantity: 1, unit_cost: "" }],
    },
    mode: "onBlur",
  });

  const { fields, append, remove } = useFieldArray({ control, name: "line_items" });
  const lines = watch("line_items") ?? [];
  const currency = watch("currency") || "CAD";
  const subtotal = lines.reduce(
    (s, l) => s + (Number(l.quantity) || 0) * (Number(l.unit_cost) || 0),
    0
  );
  const money = new Intl.NumberFormat("en-CA", { style: "currency", currency }).format(
    subtotal
  );

  const onSubmit = async (values: PurchaseOrderParsed) => {
    setFormError(null);
    const result = await createPurchaseOrder(values);
    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    router.push(`/purchase-orders/${result.id}`);
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      {formError && (
        <div className="flex items-start gap-2 border border-danger/50 bg-danger/10 px-4 py-3 text-sm text-danger">
          <AlertTriangle size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {/* Header */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <Label htmlFor="vendor_id">Vendor</Label>
          <Select id="vendor_id" {...register("vendor_id")}>
            <option value="">— Select vendor —</option>
            {vendors.map((v) => (
              <option key={v.id} value={v.id}>{v.name}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="status">Status</Label>
          <Select id="status" {...register("status")}>
            {PO_STATUSES.map((s) => (
              <option key={s} value={s}>{PO_STATUS_LABELS[s]}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="currency">Currency</Label>
          <Select id="currency" {...register("currency")}>
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="order_date">Order Date</Label>
          <Input id="order_date" type="date" {...register("order_date")} />
        </div>
        <div>
          <Label htmlFor="req_receipt_date">Req. Receipt</Label>
          <Input id="req_receipt_date" type="date" {...register("req_receipt_date")} />
        </div>
        <div>
          <Label htmlFor="carrier">Carrier</Label>
          <Input id="carrier" {...register("carrier")} />
        </div>
        <div>
          <Label htmlFor="ship_to_name">Ship To (Name)</Label>
          <Input id="ship_to_name" {...register("ship_to_name")} />
        </div>
        <div className="md:col-span-2">
          <Label htmlFor="ship_to_address">Ship To (Address)</Label>
          <Input id="ship_to_address" {...register("ship_to_address")} />
        </div>
      </section>

      {/* Line items */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[11px] uppercase tracking-widest text-ink-dim">Line Items</h3>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => append({ item_no: "", description: "", quantity: 1, unit_cost: "" })}
          >
            <Plus size={14} />
            Add Line
          </Button>
        </div>

        <div className="border border-base-600">
          <div className="grid grid-cols-[90px_1fr_80px_110px_110px_36px] gap-2 border-b border-base-600 bg-base-800 px-3 py-2 text-[10px] uppercase tracking-widest text-ink-faint">
            <span>Item no.</span>
            <span>Description</span>
            <span className="text-right">Qty</span>
            <span className="text-right">Unit Cost</span>
            <span className="text-right">Amount</span>
            <span />
          </div>
          <AnimatePresence initial={false}>
            {fields.map((field, index) => {
              const line = lines[index] ?? {};
              const amount = (Number(line.quantity) || 0) * (Number(line.unit_cost) || 0);
              const rowErr = errors.line_items?.[index];
              return (
                <motion.div
                  key={field.id}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: "easeOut" }}
                  className="grid grid-cols-[90px_1fr_80px_110px_110px_36px] items-center gap-2 border-b border-base-700 px-3 py-2 last:border-0"
                >
                  <Input className="h-9" {...register(`line_items.${index}.item_no` as const)} />
                  <div>
                    <Input className="h-9" placeholder="Description" {...register(`line_items.${index}.description` as const)} />
                    <FieldError message={rowErr?.description?.message} />
                  </div>
                  <Input className="h-9 text-right" type="number" step="0.001" {...register(`line_items.${index}.quantity` as const)} />
                  <Input className="h-9 text-right" type="number" step="0.01" {...register(`line_items.${index}.unit_cost` as const)} />
                  <div className="text-right text-sm tabular-nums text-ink">
                    {new Intl.NumberFormat("en-CA", { style: "currency", currency }).format(amount)}
                  </div>
                  <button
                    type="button"
                    onClick={() => fields.length > 1 && remove(index)}
                    className="flex justify-center text-ink-faint transition-colors hover:text-danger disabled:opacity-30"
                    disabled={fields.length <= 1}
                    aria-label="Remove line"
                  >
                    <Trash2 size={15} strokeWidth={1.5} />
                  </button>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        <div className="flex justify-end pt-1">
          <div className="flex w-72 items-center justify-between border-t border-base-600 pt-3">
            <span className="text-[11px] uppercase tracking-widest text-ink-dim">Total</span>
            <span className="font-serif text-2xl tabular-nums text-gold">{money}</span>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <Label htmlFor="terms">Terms</Label>
          <Input id="terms" {...register("terms")} />
        </div>
        <div>
          <Label htmlFor="notes">Notes</Label>
          <Textarea id="notes" {...register("notes")} />
        </div>
      </section>

      <div className="flex items-center justify-end gap-3 border-t border-base-600 pt-6">
        <Button type="button" variant="ghost" onClick={() => router.back()} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting && <Loader2 size={15} className="animate-spin" />}
          {isSubmitting ? "Saving…" : "Create Purchase Order"}
        </Button>
      </div>
    </form>
  );
}