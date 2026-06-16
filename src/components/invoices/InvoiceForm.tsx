"use client";

import { useState } from "react";
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Loader2, AlertTriangle } from "lucide-react";
import {
  invoiceSchema,
  type InvoiceInput,
  type InvoiceParsed,
} from "@/server/validators/invoice.schema";
import { createInvoice } from "@/server/actions/invoices";
import { Button } from "@/components/ui/Button";
import { Select, Textarea, Label } from "@/components/ui/Input";
import { LineItemEditor } from "./LineItemEditor";
import { TaxSummary } from "./TaxSummary";

export function InvoiceForm({
  customers,
}: {
  customers: { id: string; full_name: string }[];
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const methods = useForm<InvoiceInput, unknown, InvoiceParsed>({
    resolver: zodResolver(invoiceSchema),
    defaultValues: {
      customer_id: "",
      status: "issued",
      discount: "",
      tax_rate: 0.13,
      notes: "",
      line_items: [],
    },
    mode: "onBlur",
  });

  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = methods;

  const onSubmit = async (values: InvoiceParsed) => {
    setFormError(null);
    const result = await createInvoice(values);
    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    router.push(`/invoices/${result.id}`);
    router.refresh();
  };

  return (
    <FormProvider {...methods}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        {formError && (
          <div className="flex items-start gap-2 border border-danger/50 bg-danger/10 px-4 py-3 text-sm text-danger">
            <AlertTriangle size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="customer_id">Customer</Label>
            <Select id="customer_id" {...register("customer_id")}>
              <option value="">Walk-in / None</option>
              <option value="">Appointment</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.full_name}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="status">Status</Label>
            <Select id="status" {...register("status")}>
              <option value="issued">Issued (sale — marks pieces sold)</option>
              <option value="paid">Paid (sale — marks pieces sold)</option>
              <option value="draft">Draft (quote — stock untouched)</option>
            </Select>
          </div>
        </section>

        <LineItemEditor />

        <div className="grid grid-cols-1 gap-6 md:grid-cols-[1fr_auto]">
          <div>
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" placeholder="Payment terms, engraving instructions…" {...register("notes")} />
          </div>
          <div className="md:w-80">
            <TaxSummary />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-base-600 pt-6">
          <Button type="button" variant="ghost" onClick={() => router.back()} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSubmitting}>
            {isSubmitting && <Loader2 size={15} className="animate-spin" />}
            {isSubmitting ? "Saving…" : "Create Invoice"}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}