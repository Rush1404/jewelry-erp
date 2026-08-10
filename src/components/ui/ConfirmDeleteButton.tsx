"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Loader2, Check, X } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface ConfirmDeleteButtonProps {
  /** Server action bound to its target id, e.g. `deleteItem.bind(null, id)`. */
  onDelete: () => Promise<{ ok: boolean; message?: string }>;
  /** Navigate here after a successful delete (detail pages). Omit to stay put (list rows). */
  redirectTo?: string;
  label?: string;
  /** "row" = compact text link for table rows. "button" = full Button for page headers. */
  variant?: "row" | "button";
}

/**
 * Click once to arm ("Confirm" / cancel appears), click again to actually
 * delete. Keeps destructive actions out of reach of a single stray click
 * without needing a modal dialog library.
 */
export function ConfirmDeleteButton({
  onDelete,
  redirectTo,
  label = "Delete",
  variant = "row",
}: ConfirmDeleteButtonProps) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const runDelete = () => {
    startTransition(async () => {
      const result = await onDelete();
      if (!result.ok) {
        setError(result.message ?? "Delete failed.");
        setConfirming(false);
        return;
      }
      if (redirectTo) {
        router.push(redirectTo);
      }
      router.refresh();
    });
  };

  if (confirming) {
    return (
      <span className="inline-flex items-center gap-3">
        {error && <span className="text-[11px] text-danger">{error}</span>}
        <span className="inline-flex items-center gap-2">
          <button
            type="button"
            onClick={runDelete}
            disabled={isPending}
            className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider text-danger transition-colors hover:text-ink disabled:opacity-50"
          >
            {isPending ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Check size={13} strokeWidth={1.75} />
            )}
            Confirm
          </button>
          <button
            type="button"
            onClick={() => {
              setConfirming(false);
              setError(null);
            }}
            disabled={isPending}
            className="text-ink-faint transition-colors hover:text-ink"
            aria-label="Cancel delete"
          >
            <X size={13} strokeWidth={1.75} />
          </button>
        </span>
      </span>
    );
  }

  if (variant === "button") {
    return (
      <div className="flex flex-col items-end gap-1">
        {error && <span className="text-[11px] text-danger">{error}</span>}
        <Button
          type="button"
          variant="danger"
          size="md"
          onClick={() => {
            setError(null);
            setConfirming(true);
          }}
        >
          <Trash2 size={14} strokeWidth={1.75} />
          {label}
        </Button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        setError(null);
        setConfirming(true);
      }}
      className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider text-ink-faint transition-colors hover:text-danger"
    >
      <Trash2 size={13} strokeWidth={1.5} />
      {label}
    </button>
  );
}