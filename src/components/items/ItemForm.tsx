"use client";

import { useRef, useState } from "react";
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { UploadCloud, Loader2, X, AlertTriangle } from "lucide-react";
import {
  itemSchema,
  type ItemInput,
  type ItemParsed,
} from "@/server/validators/item.schema";
import { createItem, setItemImage } from "@/server/actions/items";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Select, Label, FieldError } from "@/components/ui/Input";
import { GemstoneFieldset } from "./GemstoneFieldset";

interface ItemFormProps {
  metalTypes: { id: number; name: string }[];
  vendors: { id: string; name: string }[];
}

const defaultValues: ItemInput = {
  sku: "",
  name: "",
  description: "",
  category: "",
  metal_type_id: "",
  gross_weight: "",
  metal_weight: "",
  vendor_id: "",
  cost_price: "",
  labor_cost: "",
  retail_price: "",
  image_path: "",
  gemstones: [],
};

export function ItemForm({ metalTypes, vendors }: ItemFormProps) {
  const router = useRouter();
  const supabase = createClient();

  // Three generics: input (strings) -> context -> transformed output (coerced).
  // handleSubmit therefore hands onSubmit fully-parsed ItemParsed data.
  const methods = useForm<ItemInput, unknown, ItemParsed>({
    resolver: zodResolver(itemSchema),
    defaultValues,
    mode: "onBlur",
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = methods;

  // Image is handled outside RHF (a File isn't serializable form state).
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const onPickFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    setFile(f);
    setPreview(f ? URL.createObjectURL(f) : null);
  };

  const clearFile = () => {
    setFile(null);
    setPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const onSubmit = async (values: ItemParsed) => {
    setFormError(null);

    // 1) Create the item + gemstones atomically (no image yet).
    const result = await createItem(values);
    if (!result.ok) {
      setFormError(result.message);
      return;
    }

    // 2) Name the file by the new id (unique, stable), upload, 3) patch the row.
    if (file) {
      try {
        const ext = file.name.split(".").pop() ?? "jpg";
        const path = `items/${result.id}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("item-images")
          .upload(path, file, { cacheControl: "3600", upsert: true });
        if (upErr) throw upErr;
        await setItemImage(result.id, path);
      } catch (e) {
        // Item is safely saved; the photo is optional and can be added on edit.
        console.error("Image attach failed:", e);
      }
    }

    router.push("/items");
    router.refresh();
  };

  const labelCls = ""; // placeholder for future per-field overrides

  return (
    <FormProvider {...methods}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        {formError && (
          <div className="flex items-start gap-2 border border-danger/50 bg-danger/10 px-4 py-3 text-sm text-danger">
            <AlertTriangle size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* ---- Core details -------------------------------------------------- */}
        <section className="space-y-4">
          <h3 className="text-[11px] uppercase tracking-widest text-ink-dim">
            Core Details
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="sku" className={labelCls}>SKU *</Label>
              <Input id="sku" placeholder="RNG-0001" {...register("sku")} />
              <FieldError message={errors.sku?.message} />
            </div>
            <div>
              <Label htmlFor="name">Name *</Label>
              <Input id="name" placeholder="Solitaire Engagement Ring" {...register("name")} />
              <FieldError message={errors.name?.message} />
            </div>
            <div>
              <Label htmlFor="category">Category</Label>
              <Input id="category" placeholder="Ring" {...register("category")} />
            </div>
            <div>
              <Label htmlFor="metal_type_id">Metal Type</Label>
              <Select id="metal_type_id" {...register("metal_type_id")}>
                <option value="">— Select —</option>
                {metalTypes.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </Select>
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" placeholder="Details, design notes…" {...register("description")} />
            </div>
          </div>
        </section>

        {/* ---- Sourcing & pricing ------------------------------------------- */}
        <section className="space-y-4">
          <h3 className="text-[11px] uppercase tracking-widest text-ink-dim">
            Sourcing & Pricing
          </h3>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
            <div className="col-span-2 md:col-span-1">
              <Label htmlFor="vendor_id">Primary Vendor</Label>
              <Select id="vendor_id" {...register("vendor_id")}>
                <option value="">— None —</option>
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>{v.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="gross_weight">Gross Weight (g)</Label>
              <Input id="gross_weight" type="number" step="0.001" {...register("gross_weight")} />
              <FieldError message={errors.gross_weight?.message} />
            </div>
            <div>
              <Label htmlFor="metal_weight">Metal Weight (g)</Label>
              <Input id="metal_weight" type="number" step="0.001" {...register("metal_weight")} />
              <FieldError message={errors.metal_weight?.message} />
            </div>
            <div>
              <Label htmlFor="cost_price">Cost Price</Label>
              <Input id="cost_price" type="number" step="0.01" {...register("cost_price")} />
              <FieldError message={errors.cost_price?.message} />
            </div>
            <div>
              <Label htmlFor="labor_cost">Labor Cost</Label>
              <Input id="labor_cost" type="number" step="0.01" placeholder="0.00" {...register("labor_cost")} />
              <FieldError message={errors.labor_cost?.message} />
            </div>
            <div>
              <Label htmlFor="retail_price">Retail Price *</Label>
              <Input id="retail_price" type="number" step="0.01" {...register("retail_price")} />
              <FieldError message={errors.retail_price?.message} />
            </div>
          </div>
        </section>

        {/* ---- Image -------------------------------------------------------- */}
        <section className="space-y-3">
          <h3 className="text-[11px] uppercase tracking-widest text-ink-dim">
            Image
          </h3>
          {preview ? (
            <div className="flex items-center gap-4 border border-base-600 bg-base-800 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="Preview" className="h-20 w-20 object-cover" />
              <div className="flex-1 truncate text-sm text-ink-dim">{file?.name}</div>
              <button
                type="button"
                onClick={clearFile}
                className="text-ink-faint transition-colors hover:text-danger"
                aria-label="Remove image"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>
          ) : (
            <label
              htmlFor="image"
              className="flex cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-base-600 bg-base-800/40 px-4 py-10 text-center transition-colors hover:border-base-500"
            >
              <UploadCloud size={22} strokeWidth={1.25} className="text-ink-faint" />
              <span className="text-xs text-ink-dim">
                Click to upload a photo (stored privately)
              </span>
            </label>
          )}
          <input
            id="image"
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={onPickFile}
            className="hidden"
          />
        </section>

        {/* ---- Gemstones (dynamic) ------------------------------------------ */}
        <GemstoneFieldset />

        {/* ---- Actions ------------------------------------------------------ */}
        <div className="flex items-center justify-end gap-3 border-t border-base-600 pt-6">
          <Button
            type="button"
            variant="ghost"
            onClick={() => router.back()}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSubmitting}>
            {isSubmitting && <Loader2 size={15} className="animate-spin" />}
            {isSubmitting ? "Saving…" : "Create Item"}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
