"use client";

import { useState } from "react";
import { useFormContext, useFieldArray } from "react-hook-form";
import { motion, AnimatePresence } from "framer-motion";
import { ScanLine, Plus, Trash2, Loader2 } from "lucide-react";
import type { InvoiceInput } from "@/server/validators/invoice.schema";
import { lookupUnitByBarcode } from "@/server/actions/invoices";
import { Input, FieldError } from "@/components/ui/Input";

const currency = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
});

export function LineItemEditor() {
  const {
    control,
    register,
    getValues,
    watch,
    formState: { errors },
  } = useFormContext<InvoiceInput>();

  const { fields, append, remove } = useFieldArray({ control, name: "line_items" });

  const [scan, setScan] = useState("");
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);

  const lines = watch("line_items") ?? [];

  const handleScan = async () => {
    const code = scan.trim();
    if (!code) return;
    setScanError(null);
    setScanning(true);
    try {
      const result = await lookupUnitByBarcode(code);
      if (!result.ok) {
        setScanError(result.message);
        return;
      }
      // Prevent adding the same physical piece twice.
      const existing = (getValues("line_items") ?? []) as { inventory_unit_id?: string }[];
      if (existing.some((l) => l.inventory_unit_id === result.unit.id)) {
        setScanError("That piece is already on this invoice.");
        return;
      }
      append({
        inventory_unit_id: result.unit.id,
        item_id: result.unit.item_id,
        description: `${result.unit.name} · ${result.unit.barcode}`,
        unit_price: result.unit.retail_price ?? 0,
        quantity: 1,
      });
      setScan("");
    } finally {
      setScanning(false);
    }
  };

  const addCustomLine = () =>
    append({
      inventory_unit_id: undefined,
      item_id: undefined,
      description: "",
      unit_price: "",
      quantity: 1,
    });

  return (
    <section className="space-y-4">
      <h3 className="text-[11px] uppercase tracking-widest text-ink-dim">Line Items</h3>

      {/* Scan bar */}
      <div className="flex items-center gap-2 border border-base-600 bg-base-800/60 p-2">
        <ScanLine size={16} strokeWidth={1.5} className="ml-1 shrink-0 text-gold-dim" />
        <input
          value={scan}
          onChange={(e) => setScan(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault(); // scanners send Enter — don't submit the form
              handleScan();
            }
          }}
          placeholder="Scan or type a barcode, press Enter"
          className="h-9 flex-1 rounded-none border border-base-600 bg-base-900 px-3 text-sm text-ink outline-none placeholder:text-ink-faint focus:border-gold"
        />
        <button
          type="button"
          onClick={handleScan}
          disabled={scanning}
          className="inline-flex h-9 items-center gap-1 rounded-none border border-base-600 bg-base-800 px-3 text-xs uppercase tracking-wider text-ink transition-colors hover:bg-base-700 disabled:opacity-40"
        >
          {scanning ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />}
          Add
        </button>
      </div>
      {scanError && <p className="text-xs text-danger">{scanError}</p>}

      {/* Lines */}
      {fields.length === 0 ? (
        <div className="border border-dashed border-base-600 bg-base-800/40 px-4 py-10 text-center text-xs text-ink-faint">
          No line items. Scan a piece or add a custom line.
        </div>
      ) : (
        <div className="border border-base-600">
          <div className="grid grid-cols-[1fr_110px_70px_110px_40px] gap-2 border-b border-base-600 bg-base-800 px-3 py-2 text-[10px] uppercase tracking-widest text-ink-faint">
            <span>Description</span>
            <span className="text-right">Unit Price</span>
            <span className="text-right">Qty</span>
            <span className="text-right">Total</span>
            <span />
          </div>
          <AnimatePresence initial={false}>
            {fields.map((field, index) => {
              const isUnit = Boolean(
                (field as { inventory_unit_id?: string }).inventory_unit_id
              );
              const line = lines[index] ?? {};
              const lineTotal =
                (Number(line.unit_price) || 0) * (Number(line.quantity) || 0);
              const rowErr = errors.line_items?.[index];
              return (
                <motion.div
                  key={field.id}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: "easeOut" }}
                  className="grid grid-cols-[1fr_110px_70px_110px_40px] items-center gap-2 border-b border-base-700 px-3 py-2 last:border-0"
                >
                  {/* hidden refs so the unit/item travel with the submit */}
                  <input type="hidden" {...register(`line_items.${index}.inventory_unit_id` as const)} />
                  <input type="hidden" {...register(`line_items.${index}.item_id` as const)} />

                  <div>
                    <Input
                      className="h-9"
                      placeholder="Description"
                      {...register(`line_items.${index}.description` as const)}
                    />
                    <FieldError message={rowErr?.description?.message} />
                  </div>
                  <Input
                    className="h-9 text-right"
                    type="number"
                    step="0.01"
                    {...register(`line_items.${index}.unit_price` as const)}
                  />
                  <Input
                    className="h-9 text-right disabled:opacity-50"
                    type="number"
                    min={1}
                    step={1}
                    disabled={isUnit}
                    title={isUnit ? "Serialized piece — quantity is 1" : undefined}
                    {...register(`line_items.${index}.quantity` as const)}
                  />
                  <div className="text-right text-sm tabular-nums text-ink">
                    {currency.format(lineTotal)}
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    className="flex justify-center text-ink-faint transition-colors hover:text-danger"
                    aria-label="Remove line"
                  >
                    <Trash2 size={15} strokeWidth={1.5} />
                  </button>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <button
        type="button"
        onClick={addCustomLine}
        className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider text-ink-faint transition-colors hover:text-gold"
      >
        <Plus size={13} strokeWidth={1.75} />
        Add custom line
      </button>

      {typeof errors.line_items?.message === "string" && (
        <p className="text-xs text-danger">{errors.line_items.message}</p>
      )}
    </section>
  );
}