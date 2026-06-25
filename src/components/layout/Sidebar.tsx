"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Users,
  Building2,
  Gem,
  Boxes,
  FileText,
  ScrollText,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import type { UserRole } from "@/lib/types";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  roles?: UserRole[]; // omitted = visible to everyone
}

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/vendors", label: "Vendors", icon: Building2, roles: ["admin", "inventory_manager"] },
  { href: "/customers", label: "Customers", icon: Users, roles: ["admin", "sales"] },
  { href: "/items", label: "Items", icon: Gem, roles: ["admin", "inventory_manager"] },
  { href: "/inventory", label: "Inventory", icon: Boxes, roles: ["admin", "inventory_manager"] },
  { href: "/invoices", label: "Invoices", icon: FileText, roles: ["admin", "sales"] },
  { href: "/purchase-orders", label: "Purchase Orders", icon: ScrollText, roles: ["admin", "inventory_manager"] },
];

export function Sidebar() {
  const pathname = usePathname();
  const { hasRole, role } = useAuth();

  const visible = NAV.filter((item) => !item.roles || (role && hasRole(...item.roles)));

  return (
    <aside className="flex h-full w-60 shrink-0 flex-col border-r border-base-600 bg-base-900">
      <div className="flex h-16 items-center border-b border-base-600 px-6">
        <span className="font-serif text-lg tracking-widest text-gold">Jina's Jewels</span>
        <span className="ml-2 text-[10px] uppercase tracking-widest text-ink-faint">ERP</span>
      </div>

      <nav className="flex-1 overflow-y-auto py-4">
        {visible.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className="relative flex items-center gap-3 px-6 py-3 text-sm transition-colors duration-150"
            >
              {active && (
                <motion.span
                  layoutId="sidebar-active"
                  className="absolute inset-y-0 left-0 w-[2px] bg-gold"
                  transition={{ duration: 0.2, ease: "easeOut" }}
                />
              )}
              <Icon size={17} strokeWidth={1.5} />
              <span
                className={
                  active
                    ? "tracking-wide text-ink"
                    : "tracking-wide text-ink-dim hover:text-ink"
                }
              >
                {label}
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-base-600 px-6 py-4 text-[10px] uppercase tracking-widest text-ink-faint">
        v0.1 · Internal
      </div>
    </aside>
  );
}