"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Loader2, AlertTriangle } from "lucide-react";
import {
  vendorSchema,
  type VendorInput,
  type VendorParsed,
} from "@/server/validators/vendor.schema";
import { createVendor, updateVendor } from "@/server/actions/vendors";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Label, FieldError } from "@/components/ui/Input";

export interface VendorInitial {
  id: string;
  name: string;
  contact_name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  payment_terms: string | null;
  notes: string | null;
  is_active: boolean;
}

export function VendorForm({ initial }: { initial?: VendorInitial }) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<VendorInput, unknown, VendorParsed>({
    resolver: zodResolver(vendorSchema),
    defaultValues: {
      name: initial?.name ?? "",
      contact_name: initial?.contact_name ?? "",
      email: initial?.email ?? "",
      phone: initial?.phone ?? "",
      address: initial?.address ?? "",
      payment_terms: initial?.payment_terms ?? "",
      notes: initial?.notes ?? "",
      is_active: initial?.is_active ?? true,
    },
    mode: "onBlur",
  });

  const onSubmit = async (values: VendorParsed) => {
    setFormError(null);
    const result =
      isEdit && initial?.id
        ? await updateVendor(initial.id, values)
        : await createVendor(values);
    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    router.push("/vendors");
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

      <section className="space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="name">Name *</Label>
            <Input id="name" placeholder="Acme Gold Supply" {...register("name")} />
            <FieldError message={errors.name?.message} />
          </div>
          <div>
            <Label htmlFor="contact_name">Contact Name</Label>
            <Input id="contact_name" {...register("contact_name")} />
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" {...register("email")} />
            <FieldError message={errors.email?.message} />
          </div>
          <div>
            <Label htmlFor="phone">Phone</Label>
            <Input id="phone" {...register("phone")} />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="address">Address</Label>
            <Input id="address" {...register("address")} />
          </div>
          <div>
            <Label htmlFor="payment_terms">Payment Terms</Label>
            <Input id="payment_terms" placeholder="Net 30 · COD" {...register("payment_terms")} />
          </div>
          <div className="flex items-end pb-1">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-dim">
              <input
                type="checkbox"
                {...register("is_active")}
                className="h-4 w-4 rounded-none border border-base-600 bg-base-800 accent-[#c5a572]"
              />
              Active vendor
            </label>
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" {...register("notes")} />
          </div>
        </div>
      </section>

      <div className="flex items-center justify-end gap-3 border-t border-base-600 pt-6">
        <Button type="button" variant="ghost" onClick={() => router.back()} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting && <Loader2 size={15} className="animate-spin" />}
          {isSubmitting ? "Saving…" : isEdit ? "Save Changes" : "Create Vendor"}
        </Button>
      </div>
    </form>
  );
}