import { z } from "zod";

/**
 * Validation lives here so BOTH the client form (react-hook-form resolver)
 * and the server action (defense-in-depth re-parse) share one source of truth.
 *
 * Form inputs arrive as strings ("" for blank). We preprocess empty values to
 * `undefined` so optional numeric fields don't coerce "" into 0, then coerce.
 */

const emptyToUndefined = (v: unknown) =>
  v === "" || v === null ? undefined : v;

const optionalNumber = z.preprocess(
  emptyToUndefined,
  z.coerce
    .number({ invalid_type_error: "Must be a number" })
    .nonnegative("Cannot be negative")
    .optional()
);

const optionalPositiveInt = z.preprocess(
  emptyToUndefined,
  z.coerce.number().int().positive().optional()
);

// ----- Gemstone (one repeatable row) ----------------------------------------
// Text fields, not diamond-only enums, so colored stones fit the same shape.
export const gemstoneSchema = z.object({
  stone_type: z.string().trim().min(1, "Stone type is required"),
  shape: z.string().trim().optional(),
  carat: optionalNumber,
  cut: z.string().trim().optional(), // maps to db column `cut_grade` in the action
  clarity: z.string().trim().optional(),
  color: z.string().trim().optional(),
  quantity: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1, "Min 1").default(1)
  ),
  certificate: z.string().trim().optional(),
});

// ----- Item -----------------------------------------------------------------
export const itemSchema = z.object({
  sku: z.string().trim().min(1, "SKU is required"),
  name: z.string().trim().min(1, "Name is required"),
  description: z.string().trim().optional(),
  category: z.string().trim().optional(),
  metal_type_id: optionalPositiveInt,
  gross_weight: optionalNumber,
  metal_weight: optionalNumber,
  vendor_id: z.preprocess(emptyToUndefined, z.string().uuid().optional()),
  cost_price: optionalNumber,
  labor_cost: z.preprocess(
    emptyToUndefined,
    z.coerce.number().nonnegative().default(0)
  ),
  retail_price: z.preprocess(
    emptyToUndefined,
    z.coerce
      .number({ required_error: "Retail price is required" })
      .nonnegative("Cannot be negative")
  ),
  image_path: z.string().optional(),
  gemstones: z.array(gemstoneSchema).default([]),
});

/** Form-side type (strings allowed, used for RHF defaultValues). */
export type ItemInput = z.input<typeof itemSchema>;
/** Server-side type (coerced/validated, handed to the action). */
export type ItemParsed = z.output<typeof itemSchema>;
export type GemstoneInput = z.input<typeof gemstoneSchema>;
