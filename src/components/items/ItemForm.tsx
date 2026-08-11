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
import {
  createItem,
  updateItem,
  setItemImage,
  clearItemImage,
} from "@/server/actions/items";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Select, Label, FieldError } from "@/components/ui/Input";
import { GemstoneFieldset } from "./GemstoneFieldset";

export interface ItemInitialGemstone {
  stone_type: string;
  shape: string | null;
  carat: number | null;
  cut_grade: string | null;
  clarity: string | null;
  color: string | null;
  quantity: number | null;
  certificate: string | null;
}

export interface ItemInitial {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  category: string | null;
  /** Metal name text (e.g. "18k Yellow Gold"), not the metal_types id. */
  metal_type: string | null;
  gross_weight: number | null;
  metal_weight: number | null;
  vendor_id: string | null;
  cost_price: number | null;
  labor_cost: number | null;
  retail_price: number | null;
  /** Raw storage path (e.g. "items/<id>.jpg"), used for removal. */
  image_path: string | null;
  /** Short-lived signed URL for display, minted server-side. */
  imageUrl: string | null;
  gemstones: ItemInitialGemstone[];
}

interface ItemFormProps {
  vendors: { id: string; name: string }[];
  /** Present only on the edit route — switches the form into update mode. */
  initial?: ItemInitial;
}

const BLANK_DEFAULTS: ItemInput = {
  sku: "",
  name: "",
  description: "",
  category: "",
  metal_type: "",
  gross_weight: "",
  metal_weight: "",
  vendor_id: "",
  cost_price: "",
  labor_cost: "",
  retail_price: "",
  image_path: "",
  gemstones: [],
};

function toStr(n: number | null): string {
  return n != null ? String(n) : "";
}

function buildDefaults(initial: ItemInitial): ItemInput {
  return {
    sku: initial.sku,
    name: initial.name,
    description: initial.description ?? "",
    category: initial.category ?? "",
    metal_type: initial.metal_type ?? "",
    gross_weight: toStr(initial.gross_weight),
    metal_weight: toStr(initial.metal_weight),
    vendor_id: initial.vendor_id ?? "",
    cost_price: toStr(initial.cost_price),
    labor_cost: toStr(initial.labor_cost),
    retail_price: toStr(initial.retail_price),
    image_path: initial.image_path ?? "",
    gemstones: initial.gemstones.map((g) => ({
      stone_type: g.stone_type,
      shape: g.shape ?? "",
      carat: toStr(g.carat),
      cut: g.cut_grade ?? "", // db column cut_grade -> form field cut
      clarity: g.clarity ?? "",
      color: g.color ?? "",
      quantity: g.quantity ?? 1,
      certificate: g.certificate ?? "",
    })),
  };
}

export function ItemForm({ vendors, initial }: ItemFormProps) {
  const router = useRouter();
  const supabase = createClient();
  const isEdit = Boolean(initial?.id);

  // Three generics: input (strings) -> context -> transformed output (coerced).
  // handleSubmit therefore hands onSubmit fully-parsed ItemParsed data.
  const methods = useForm<ItemInput, unknown, ItemParsed>({
    resolver: zodResolver(itemSchema),
    defaultValues: initial ? buildDefaults(initial) : BLANK_DEFAULTS,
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
  // The item's already-saved photo (edit mode only) — separate from `preview`,
  // which only ever holds a freshly-picked, not-yet-uploaded file.
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(
    initial?.imageUrl ?? null
  );
  const [imageRemoved, setImageRemoved] = useState(false);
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

  const removeExistingImage = () => {
    setExistingImageUrl(null);
    setImageRemoved(true);
  };

  const onSubmit = async (values: ItemParsed) => {
    setFormError(null);

    // 1) Create or update the item + gemstones atomically (no image change yet).
    const result =
      isEdit && initial?.id
        ? await updateItem(initial.id, values)
        : await createItem(values);
    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    const id = result.id;

    // 2) Apply any image change: a newly-picked file wins, otherwise an
    //    explicit removal, otherwise the existing photo is left untouched.
    if (file) {
      try {
        const ext = file.name.split(".").pop() ?? "jpg";
        const path = `items/${id}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("item-images")
          .upload(path, file, { cacheControl: "3600", upsert: true });
        if (upErr) throw upErr;
        await setItemImage(id, path);
      } catch (e) {
        // Item is safely saved; the photo is optional and can be retried.
        console.error("Image attach failed:", e);
      }
    } else if (isEdit && imageRemoved && initial?.image_path) {
      try {
        await clearItemImage(id, initial.image_path);
      } catch (e) {
        console.error("Image removal failed:", e);
      }
    }

    router.push(isEdit ? `/items/${id}` : "/items");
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
              <Label htmlFor="metal_type">Metal Type</Label>
              <Input id="metal_type" placeholder="18k Yellow Gold" {...register("metal_type")} />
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
                aria-label="Cancel new photo"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>
          ) : existingImageUrl ? (
            <div className="flex items-center gap-4 border border-base-600 bg-base-800 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={existingImageUrl} alt={initial?.name ?? "Item"} className="h-20 w-20 object-cover" />
              <div className="flex-1 text-sm text-ink-dim">Current photo</div>
              <label
                htmlFor="image"
                className="cursor-pointer text-[11px] uppercase tracking-wider text-ink-faint transition-colors hover:text-gold"
              >
                Replace
              </label>
              <button
                type="button"
                onClick={removeExistingImage}
                className="text-ink-faint transition-colors hover:text-danger"
                aria-label="Remove photo"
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
            {isSubmitting ? "Saving…" : isEdit ? "Save Changes" : "Create Item"}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}