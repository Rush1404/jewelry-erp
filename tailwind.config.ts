import type { Config } from "tailwindcss";

/**
 * Design tokens for the jewelry ERP.
 * - Charcoal/near-black backgrounds, muted gold + silver accents.
 * - borderRadius.DEFAULT is 0 so the whole app is squared by default;
 *   you never have to remember `rounded-none`.
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        base: {
          black: "#000000",
          900: "#0a0a0a", // app background
          800: "#121212", // panels / cards
          700: "#1a1a1a", // raised surfaces / hover
          600: "#262626", // borders
          500: "#3a3a3a", // muted borders
        },
        gold: {
          DEFAULT: "#c5a572", // muted, not gaudy
          dim: "#9c834f",
          bright: "#e3c98f",
        },
        silver: {
          DEFAULT: "#c0c0c8",
          dim: "#8a8a92",
        },
        ink: {
          DEFAULT: "#ededed", // primary text
          dim: "#a3a3a3", // secondary text
          faint: "#6b6b6b", // tertiary / placeholders
        },
        danger: "#b54a4a",
        success: "#5a8a6a",
      },
      borderRadius: {
        DEFAULT: "0px", // squared everything
        none: "0px",
        sm: "0px",
        md: "0px",
        lg: "0px",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui"],
        serif: ["var(--font-serif)", "ui-serif", "Georgia"],
      },
      letterSpacing: {
        wider: "0.08em",
        widest: "0.18em", // for small-caps section labels
      },
    },
  },
  plugins: [],
};

export default config;
