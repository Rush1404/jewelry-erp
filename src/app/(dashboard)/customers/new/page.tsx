import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { CustomerForm } from "@/components/crm/CustomerForm";

export default function NewCustomerPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-8">
        <Link
          href="/customers"
          className="mb-4 inline-flex items-center gap-1 text-[11px] uppercase tracking-widest text-ink-faint transition-colors hover:text-ink-dim"
        >
          <ChevronLeft size={14} strokeWidth={1.5} />
          Customers
        </Link>
        <h1 className="font-serif text-2xl tracking-wide text-ink">New Customer</h1>
      </header>
      <CustomerForm />
    </div>
  );
}