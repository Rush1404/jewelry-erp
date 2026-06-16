"use client";

import { forwardRef } from "react";
import { Slot } from "@radix-ui/react-slot";
import { motion, type HTMLMotionProps } from "framer-motion";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends Omit<HTMLMotionProps<"button">, "ref"> {
  variant?: Variant;
  size?: Size;
  /**
   * Render as the child element instead of a <button> (Radix Slot).
   * Lets a Button BE a <Link> without nesting <a> inside <button>.
   * Note: motion micro-interactions apply to the native button path;
   * asChild yields the styled element to the consumer.
   */
  asChild?: boolean;
}

const variants: Record<Variant, string> = {
  // Muted gold fill — the single "premium" accent. Squared, no glow.
  primary:
    "bg-gold text-base-900 border border-gold hover:bg-gold-bright hover:border-gold-bright",
  secondary:
    "bg-base-800 text-ink border border-base-600 hover:bg-base-700 hover:border-base-500",
  ghost:
    "bg-transparent text-ink-dim border border-transparent hover:text-ink hover:border-base-600",
  danger:
    "bg-transparent text-danger border border-danger/60 hover:bg-danger hover:text-ink",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-xs",
  md: "h-10 px-5 text-sm",
  lg: "h-12 px-7 text-sm",
};

const base = [
  "inline-flex items-center justify-center gap-2 select-none",
  "font-medium uppercase tracking-wider rounded-none",
  "transition-colors duration-150 outline-none",
  "focus-visible:ring-1 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-base-900",
  "disabled:opacity-40 disabled:pointer-events-none",
].join(" ");

/**
 * Squared button (rounded-none is also the global Tailwind default, so it
 * can't accidentally round). Animations are deliberately restrained: a quick
 * easeOut opacity-on-hover and scale: 0.98 on tap — a tween, not a spring,
 * so nothing bounces. Reads "serious," not "playful."
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { variant = "primary", size = "md", className = "", disabled, asChild, ...props },
    ref
  ) => {
    const classes = [base, variants[variant], sizes[size], className].join(" ");

    // Polymorphic path: hand styling to the consumer's element (e.g. <Link>).
    if (asChild) {
      return (
        <Slot className={classes} {...(props as React.HTMLAttributes<HTMLElement>)}>
          {props.children}
        </Slot>
      );
    }

    return (
      <motion.button
        ref={ref}
        disabled={disabled}
        whileHover={disabled ? undefined : { opacity: 0.92 }}
        whileTap={disabled ? undefined : { scale: 0.98 }}
        transition={{ duration: 0.12, ease: "easeOut" }}
        className={classes}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";
