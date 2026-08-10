"use client";

import Link from "next/link";
import { Tag } from "lucide-react";
import { StatusBadge } from "./StatusBadge";
import { deleteInventoryUnit } from "@/server/actions/inventory";
import { ConfirmDeleteButton } from "@/components/ui/ConfirmDeleteButton";

export type InventoryStatus =
  | "in_stock"
  | "reserved"
  | "sold"
  | "out_for_repair"
  | "on_memo"
  | "consignment"
  | "lost";

export interface UnitRow {
  id: string;
  barcode: string;
  status: InventoryStatus;
  location: string | null;
  itemName: string;
  itemSku: string;
  metal: string | null;
  retailPrice: number | null;
}

const currency = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
});

export function UnitTable({ rows }: { rows: UnitRow[] }) {
  if (rows.length === 0) {
    return (
      <div className="border border-dashed border-base-600 bg-base-800/40 px-4 py-16 text-center text-sm text-ink-faint">
        No inventory units yet. Add an item to stock from the catalog.
      </div>
    );
  }

  return (
    <div className="border border-base-600">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-base-600 bg-base-800 text-left">
            {["Barcode", "Item", "Metal", "Location", "Retail", "Status", ""].map(
              (h) => (
                <th
                  key={h}
                  className="px-4 py-3 text-[10px] font-medium uppercase tracking-widest text-ink-faint"
                >
                  {h}
                </th>
              )
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((u) => (
            <tr
              key={u.id}
              className="border-b border-base-700 transition-colors last:border-0 hover:bg-base-800/60"
            >
              <td className="px-4 py-3 font-mono text-xs text-gold-dim">
                {u.barcode}
              </td>
              <td className="px-4 py-3">
                <div className="text-ink">{u.itemName}</div>
                <div className="text-[11px] text-ink-faint">{u.itemSku}</div>
              </td>
              <td className="px-4 py-3 text-ink-dim">{u.metal ?? "—"}</td>
              <td className="px-4 py-3 text-ink-dim">{u.location ?? "—"}</td>
              <td className="px-4 py-3 tabular-nums text-ink">
                {u.retailPrice != null ? currency.format(u.retailPrice) : "—"}
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={u.status} />
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center justify-end gap-4">
                  <Link
                    href={`/inventory/${u.id}`}
                    className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider text-ink-faint transition-colors hover:text-gold"
                  >
                    <Tag size={13} strokeWidth={1.5} />
                    Label
                  </Link>
                  <ConfirmDeleteButton onDelete={deleteInventoryUnit.bind(null, u.id)} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}