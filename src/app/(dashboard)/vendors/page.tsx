import Link from "next/link";
import { Plus, Pencil } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export default async function VendorsPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vendors")
    .select("id, name, contact_name, email, phone, payment_terms, is_active")
    .order("name");

  const rows = data ?? [];

  return (
    <div>
      <header className="mb-8 flex items-end justify-between">
        <div>
          <h1 className="font-serif text-2xl tracking-wide text-ink">Vendors</h1>
          <p className="mt-1 text-sm text-ink-dim">
            {rows.length} {rows.length === 1 ? "supplier" : "suppliers"}
          </p>
        </div>
        <Link
          href="/vendors/new"
          className="inline-flex h-10 items-center gap-2 rounded-none border border-gold bg-gold px-5 text-sm uppercase tracking-wider text-base-900 transition-colors hover:bg-gold-bright"
        >
          <Plus size={15} strokeWidth={1.75} />
          New Vendor
        </Link>
      </header>

      {error ? (
        <div className="border border-danger/50 bg-danger/10 px-4 py-3 text-sm text-danger">
          Failed to load vendors: {error.message}
        </div>
      ) : rows.length === 0 ? (
        <div className="border border-dashed border-base-600 bg-base-800/40 px-4 py-16 text-center text-sm text-ink-faint">
          No vendors yet.{" "}
          <Link href="/vendors/new" className="text-gold hover:text-gold-bright">
            Add your first vendor
          </Link>
          .
        </div>
      ) : (
        <div className="border border-base-600">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-base-600 bg-base-800 text-left">
                {["Name", "Contact", "Email", "Phone", "Terms", ""].map((h) => (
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
              {rows.map((v) => (
                <tr
                  key={v.id as string}
                  className="border-b border-base-700 transition-colors last:border-0 hover:bg-base-800/60"
                >
                  <td className="px-4 py-3">
                    <span className="text-ink">{v.name as string}</span>
                    {!v.is_active && (
                      <span className="ml-2 text-[10px] uppercase tracking-wider text-ink-faint">
                        inactive
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-ink-dim">{(v.contact_name as string) ?? "—"}</td>
                  <td className="px-4 py-3 text-ink-dim">{(v.email as string) ?? "—"}</td>
                  <td className="px-4 py-3 text-ink-dim">{(v.phone as string) ?? "—"}</td>
                  <td className="px-4 py-3 text-ink-dim">{(v.payment_terms as string) ?? "—"}</td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/vendors/${v.id}/edit`}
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