"use client";

import { forwardRef } from "react";

// Single source for the squared dark field look. focus border + ring in gold.
const fieldBase =
  "w-full rounded-none bg-base-800 border border-base-600 text-ink text-sm " +
  "px-3 transition-colors duration-150 outline-none placeholder:text-ink-faint " +
  "focus:border-gold focus-visible:ring-1 focus-visible:ring-gold focus-visible:ring-offset-0 " +
  "disabled:opacity-40 disabled:pointer-events-none";

export const Input = forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className = "", ...props }, ref) => (
  <input ref={ref} className={`${fieldBase} h-10 ${className}`} {...props} />
));
Input.displayName = "Input";

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className = "", ...props }, ref) => (
  <textarea
    ref={ref}
    className={`${fieldBase} min-h-[84px] resize-y py-2 ${className}`}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export const Select = forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className = "", children, ...props }, ref) => (
  <select ref={ref} className={`${fieldBase} h-10 ${className}`} {...props}>
    {children}
  </select>
));
Select.displayName = "Select";

export function Label({
  htmlFor,
  children,
  className = "",
}: {
  htmlFor?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className={`mb-1.5 block text-[11px] uppercase tracking-widest text-ink-dim ${className}`}
    >
      {children}
    </label>
  );
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs text-danger">{message}</p>;
}
