import type { InventoryStatus } from "@/components/inventory/UnitTable";

// Muted, distinct colors per state. Squared chip (not a pill) to honor the
// global rounded-none system — swap `rounded-none` for `rounded-full` here if
// you'd rather have true pills.
const STATUS_CONFIG: Record<
  InventoryStatus,
  { label: string; color: string }
> = {
  in_stock:       { label: "In Stock",       color: "#5a8a6a" }, // muted green
  reserved:       { label: "Reserved",       color: "#6b8299" }, // slate blue
  sold:           { label: "Sold",           color: "#8a8a92" }, // neutral silver
  out_for_repair: { label: "Out for Repair", color: "#b08a4a" }, // amber
  on_memo:        { label: "On Memo",        color: "#c5a572" }, // gold
  consignment:    { label: "Consignment",    color: "#8a78b0" }, // violet
  lost:           { label: "Lost",           color: "#b54a4a" }, // danger
};

export function StatusBadge({ status }: { status: InventoryStatus }) {
  const cfg = STATUS_CONFIG[status] ?? {
    label: status,
    color: "#8a8a92",
  };

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-none border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider"
      style={{
        color: cfg.color,
        borderColor: `${cfg.color}55`, // ~33% alpha border
        backgroundColor: `${cfg.color}14`, // ~8% alpha fill
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-none"
        style={{ backgroundColor: cfg.color }}
      />
      {cfg.label}
    </span>
  );
}
