import Link from "next/link";
import { Plus, Pencil } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export default async function CustomersPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customers")
    .select("id, full_name, email, phone, ring_size")
    .order("full_name");

  const rows = data ?? [];

  return (
    <div>
      <header className="mb-8 flex items-end justify-between">
        <div>
          <h1 className="font-serif text-2xl tracking-wide text-ink">Customers</h1>
          <p className="mt-1 text-sm text-ink-dim">
            {rows.length} {rows.length === 1 ? "customer" : "customers"}
          </p>
        </div>
        <Link
          href="/customers/new"
          className="inline-flex h-10 items-center gap-2 rounded-none border border-gold bg-gold px-5 text-sm uppercase tracking-wider text-base-900 transition-colors hover:bg-gold-bright"
        >
          <Plus size={15} strokeWidth={1.75} />
          New Customer
        </Link>
      </header>

      {error ? (
        <div className="border border-danger/50 bg-danger/10 px-4 py-3 text-sm text-danger">
          Failed to load customers: {error.message}
        </div>
      ) : rows.length === 0 ? (
        <div className="border border-dashed border-base-600 bg-base-800/40 px-4 py-16 text-center text-sm text-ink-faint">
          No customers yet.{" "}
          <Link href="/customers/new" className="text-gold hover:text-gold-bright">
            Add your first customer
          </Link>
          .
        </div>
      ) : (
        <div className="border border-base-600">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-base-600 bg-base-800 text-left">
                {["Name", "Email", "Phone", "Ring Size", ""].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-[10px] font-medium uppercase tracking-widest text-ink-faint"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr
                  key={c.id as string}
                  className="border-b border-base-700 transition-colors last:border-0 hover:bg-base-800/60"
                >
                  <td className="px-4 py-3 text-ink">{c.full_name as string}</td>
                  <td className="px-4 py-3 text-ink-dim">{(c.email as string) ?? "—"}</td>
                  <td className="px-4 py-3 text-ink-dim">{(c.phone as string) ?? "—"}</td>
                  <td className="px-4 py-3 tabular-nums text-ink-dim">
                    {c.ring_size != null ? String(c.ring_size) : "—"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/customers/${c.id}/edit`}
                      className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider text-ink-faint transition-colors hover:text-gold"
                    >
                      <Pencil size={13} strokeWidth={1.5} />
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}