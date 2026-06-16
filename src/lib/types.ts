export type UserRole = "admin" | "sales" | "inventory_manager";

export interface Profile {
  id: string;
  full_name: string | null;
  role: UserRole;
  is_active: boolean;
}

/** Human-readable labels for the role badge. */
export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Administrator",
  sales: "Sales",
  inventory_manager: "Inventory Manager",
};
