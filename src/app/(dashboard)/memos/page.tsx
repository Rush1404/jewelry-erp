import { createClient } from "@/lib/supabase/server";

function one<T>(rel: T | T[] | null): T | null {
  return Array.isArray(rel) ? rel[0] ?? null : rel ?? null;
}

const DIRECTION_LABEL: Record<string, string> = {
  consignment_in: "Consignment In",
  memo_out: "Memo Out",
};

const STATUS_COLOR: Record<string, string> = {
  open: "#6b8299",
  partially_returned: "#b08a4a",
  closed: "#5a8a6a",
  converted: "#8a78b0",
};

function StatusChip({ status }: { status: string }) {
  const color = STATUS_COLOR[status] ?? "#8a8a92";
  return (
    <span
      className="inline-flex items-center rounded-none border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider"
      style={{ color, borderColor: `${color}55`, backgroundColor: `${color}14` }}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
}

export default async function MemosPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("memos")
    .select(
      `
      id, memo_number, direction, status, issue_date, dealer_name,
      vendor:vendors ( name ),
      customer:customers ( full_name )
    `
    )
    .order("issue_date", { ascending: false });

  const rows = data ?? [];

  return (
    <div>
      <header className="mb-8">
        <h1 className="font-serif text-2xl tracking-wide text-ink">Memos</h1>
        <p className="mt-1 text-sm text-ink-dim">
          {rows.length} {rows.length === 1 ? "memo" : "memos"} · read-only (create
          form coming next)
        </p>
      </header>

      {error ? (
        <div className="border border-danger/50 bg-danger/10 px-4 py-3 text-sm text-danger">
          Failed to load memos: {error.message}
        </div>
      ) : rows.length === 0 ? (
        <div className="border border-dashed border-base-600 bg-base-800/40 px-4 py-16 text-center text-sm text-ink-faint">
          No memos yet.
        </div>
      ) : (
        <div className="border border-base-600">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-base-600 bg-base-800 text-left">
                {["Memo #", "Direction", "Counterparty", "Date", "Status"].map((h) => (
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
              {rows.map((m) => {
                const vendor = one((m as { vendor: unknown }).vendor) as
                  | { name?: string }
                  | null;
                const customer = one((m as { customer: unknown }).customer) as
                  | { full_name?: string }
                  | null;
                const counterparty =
                  vendor?.name ??
                  customer?.full_name ??
                  (m.dealer_name as string) ??
                  "—";
                return (
                  <tr
                    key={m.id as string}
                    className="border-b border-base-700 transition-colors last:border-0 hover:bg-base-800/60"
                  >
                    <td className="px-4 py-3 font-mono text-xs text-gold-dim">
                      {m.memo_number as string}
                    </td>
                    <td className="px-4 py-3 text-ink-dim">
                      {DIRECTION_LABEL[m.direction as string] ?? (m.direction as string)}
                    </td>
                    <td className="px-4 py-3 text-ink">{counterparty}</td>
                    <td className="px-4 py-3 text-ink-dim">
                      {m.issue_date
                        ? new Date(m.issue_date as string).toLocaleDateString("en-CA")
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <StatusChip status={m.status as string} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}