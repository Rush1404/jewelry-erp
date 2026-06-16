"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Loader2, AlertTriangle, ScanLine } from "lucide-react";
import {
  createUnitsSchema,
  STATUS_LABELS,
  INVENTORY_STATUSES,
  type CreateUnitsInput,
  type CreateUnitsParsed,
} from "@/server/validators/inventory.schema";
import { createInventoryUnits } from "@/server/actions/inventory";
import { Button } from "@/components/ui/Button";
import { Input, Select, Label, FieldError } from "@/components/ui/Input";

interface AddUnitsFormProps {
  items: { id: string; name: string; sku: string }[];
  vendors: { id: string; name: string }[];
  preselectedItemId?: string;
}

export function AddUnitsForm({
  items,
  vendors,
  preselectedItemId,
}: AddUnitsFormProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateUnitsInput, unknown, CreateUnitsParsed>({
    resolver: zodResolver(createUnitsSchema),
    defaultValues: {
      item_id: preselectedItemId ?? "",
      quantity: 1,
      status: "in_stock",
      location: "",
      acquisition_cost: "",
      acquired_from_vendor_id: "",
      serial_number: "",
    },
    mode: "onBlur",
  });

  // Serial numbers only make sense for a single physical piece.
  const isSingle = Number(watch("quantity")) <= 1;

  const onSubmit = async (values: CreateUnitsParsed) => {
    setFormError(null);
    const result = await createInventoryUnits(values);
    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    // One unit → straight to its label. Many → back to the list.
    if (result.units.length === 1) {
      router.push(`/inventory/${result.units[0].id}`);
    } else {
      router.push("/inventory");
    }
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

      <div className="flex items-center gap-2 border border-base-600 bg-base-800/60 px-4 py-3 text-xs text-ink-dim">
        <ScanLine size={15} strokeWidth={1.5} className="text-gold-dim" />
        Each unit you create is assigned its own unique, scannable barcode.
      </div>

      {/* ---- What & how many ---------------------------------------------- */}
      <section className="space-y-4">
        <h3 className="text-[11px] uppercase tracking-widest text-ink-dim">
          Catalog Item
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <Label htmlFor="item_id">Item *</Label>
            <Select id="item_id" defaultValue={preselectedItemId ?? ""} {...register("item_id")}>
              <option value="">— Select an item —</option>
              {items.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.name} ({it.sku})
                </option>
              ))}
            </Select>
            <FieldError message={errors.item_id?.message} />
          </div>
          <div>
            <Label htmlFor="quantity">Quantity *</Label>
            <Input id="quantity" type="number" min={1} max={200} step={1} {...register("quantity")} />
            <FieldError message={errors.quantity?.message} />
          </div>
        </div>
      </section>

      {/* ---- Placement & status ------------------------------------------- */}
      <section className="space-y-4">
        <h3 className="text-[11px] uppercase tracking-widest text-ink-dim">
          Placement & Status
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <Label htmlFor="status">Status</Label>
            <Select id="status" {...register("status")}>
              {INVENTORY_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="location">Location</Label>
            <Input id="location" placeholder="Safe · Display Case 3" {...register("location")} />
          </div>
          {isSingle && (
            <div>
              <Label htmlFor="serial_number">Serial Number</Label>
              <Input id="serial_number" placeholder="Optional" {...register("serial_number")} />
            </div>
          )}
        </div>
      </section>

      {/* ---- Acquisition --------------------------------------------------- */}
      <section className="space-y-4">
        <h3 className="text-[11px] uppercase tracking-widest text-ink-dim">
          Acquisition
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="acquired_from_vendor_id">Acquired From (Vendor)</Label>
            <Select id="acquired_from_vendor_id" {...register("acquired_from_vendor_id")}>
              <option value="">— None —</option>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>{v.name}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="acquisition_cost">Acquisition Cost (per unit)</Label>
            <Input id="acquisition_cost" type="number" step="0.01" placeholder="0.00" {...register("acquisition_cost")} />
            <FieldError message={errors.acquisition_cost?.message} />
          </div>
        </div>
      </section>

      <div className="flex items-center justify-end gap-3 border-t border-base-600 pt-6">
        <Button type="button" variant="ghost" onClick={() => router.back()} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting && <Loader2 size={15} className="animate-spin" />}
          {isSubmitting ? "Creating…" : "Create Units"}
        </Button>
      </div>
    </form>
  );
}
