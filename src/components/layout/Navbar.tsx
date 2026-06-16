"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { ROLE_LABELS } from "@/lib/types";
import { Button } from "@/components/ui/Button";

export function Navbar() {
  const { user, profile, role, signOut } = useAuth();
  const router = useRouter();

  const handleSignOut = async () => {
    await signOut();
    router.push("/login");
  };

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-base-600 bg-base-900 px-6">
      <div className="flex items-center gap-3">
        <span className="text-xs uppercase tracking-widest text-ink-faint">
          Retail & Manufacturing
        </span>
      </div>

      <div className="flex items-center gap-5">
        <div className="text-right leading-tight">
          <div className="text-sm text-ink">{profile?.full_name ?? user?.email}</div>
          {role && (
            <div className="text-[10px] uppercase tracking-widest text-gold-dim">
              {ROLE_LABELS[role]}
            </div>
          )}
        </div>

        <Button variant="ghost" size="sm" onClick={handleSignOut}>
          <LogOut size={14} strokeWidth={1.5} />
          Sign out
        </Button>
      </div>
    </header>
  );
}
