"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Loader2, AlertTriangle } from "lucide-react";
import {
  customerSchema,
  type CustomerInput,
  type CustomerParsed,
} from "@/server/validators/customer.schema";
import { createCustomer, updateCustomer } from "@/server/actions/customers";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Label, FieldError } from "@/components/ui/Input";

export interface CustomerInitial {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  ring_size: number | null;
  preferences: string | null;
  birthday: string | null;
  notes: string | null;
}

export function CustomerForm({ initial }: { initial?: CustomerInitial }) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CustomerInput, unknown, CustomerParsed>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      full_name: initial?.full_name ?? "",
      email: initial?.email ?? "",
      phone: initial?.phone ?? "",
      address: initial?.address ?? "",
      ring_size: initial?.ring_size ?? "",
      preferences: initial?.preferences ?? "",
      birthday: initial?.birthday ?? "",
      notes: initial?.notes ?? "",
    },
    mode: "onBlur",
  });

  const onSubmit = async (values: CustomerParsed) => {
    setFormError(null);
    const result =
      isEdit && initial?.id
        ? await updateCustomer(initial.id, values)
        : await createCustomer(values);
    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    router.push("/customers");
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
            <Label htmlFor="full_name">Full Name *</Label>
            <Input id="full_name" placeholder="Jane Doe" {...register("full_name")} />
            <FieldError message={errors.full_name?.message} />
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
          <div>
            <Label htmlFor="ring_size">Ring Size</Label>
            <Input id="ring_size" type="number" step="0.25" min="0" max="20" {...register("ring_size")} />
            <FieldError message={errors.ring_size?.message} />
          </div>
          <div>
            <Label htmlFor="birthday">Birthday</Label>
            <Input id="birthday" type="date" {...register("birthday")} />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="address">Address</Label>
            <Input id="address" {...register("address")} />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="preferences">Preferences</Label>
            <Textarea
              id="preferences"
              placeholder="Metals, styles, gemstones they like…"
              {...register("preferences")}
            />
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
          {isSubmitting ? "Saving…" : isEdit ? "Save Changes" : "Create Customer"}
        </Button>
      </div>
    </form>
  );
}