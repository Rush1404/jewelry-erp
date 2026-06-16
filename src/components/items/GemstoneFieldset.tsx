"use client";

import { useFormContext, useFieldArray } from "react-hook-form";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2, Gem } from "lucide-react";
import type { ItemInput, GemstoneInput } from "@/server/validators/item.schema";
import { Input, Label, FieldError } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

// A fresh blank stone row.
const EMPTY_STONE: GemstoneInput = {
  stone_type: "",
  shape: "",
  carat: "",
  cut: "",
  clarity: "",
  color: "",
  quantity: 1,
  certificate: "",
};

/**
 * Repeatable gemstone rows.
 *
 * useFieldArray is the key architectural choice: it keys each row by a stable
 * internal `field.id`, so append()/remove() touch ONLY that row — every other
 * row keeps its values, focus, and dirty state. No manual index juggling, no
 * state resets. AnimatePresence handles a restrained fade on enter/exit.
 *
 * Reads the parent form via context (FormProvider in ItemForm), so the
 * component is self-contained and drops into any item form.
 */
export function GemstoneFieldset() {
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<ItemInput>();

  const { fields, append, remove } = useFieldArray({ control, name: "gemstones" });

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Gem size={15} strokeWidth={1.5} className="text-gold-dim" />
          <h3 className="text-[11px] uppercase tracking-widest text-ink-dim">
            Gemstones
          </h3>
          {fields.length > 0 && (
            <span className="text-[11px] text-ink-faint">({fields.length})</span>
          )}
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => append(EMPTY_STONE)}
        >
          <Plus size={14} strokeWidth={2} />
          Add Stone
        </Button>
      </div>

      {fields.length === 0 ? (
        <div className="border border-dashed border-base-600 bg-base-800/40 px-4 py-8 text-center text-xs text-ink-faint">
          No stones added. Most pieces have at least a center stone.
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {fields.map((field, index) => {
              const rowErr = errors.gemstones?.[index];
              return (
                <motion.div
                  key={field.id}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  className="border border-base-600 bg-base-800 p-4"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-widest text-gold-dim">
                      Stone {index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      className="flex items-center gap-1 text-[11px] uppercase tracking-wider text-ink-faint transition-colors hover:text-danger"
                      aria-label={`Remove stone ${index + 1}`}
                    >
                      <Trash2 size={13} strokeWidth={1.5} />
                      Remove
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    <div className="col-span-2 md:col-span-1">
                      <Label>Stone Type *</Label>
                      <Input
                        placeholder="Diamond"
                        {...register(`gemstones.${index}.stone_type` as const)}
                      />
                      <FieldError message={rowErr?.stone_type?.message} />
                    </div>

                    <div>
                      <Label>Shape</Label>
                      <Input
                        placeholder="Round"
                        {...register(`gemstones.${index}.shape` as const)}
                      />
                    </div>

                    <div>
                      <Label>Carat</Label>
                      <Input
                        type="number"
                        step="0.001"
                        placeholder="1.250"
                        {...register(`gemstones.${index}.carat` as const)}
                      />
                      <FieldError message={rowErr?.carat?.message} />
                    </div>

                    <div>
                      <Label>Quantity</Label>
                      <Input
                        type="number"
                        min={1}
                        step={1}
                        {...register(`gemstones.${index}.quantity` as const)}
                      />
                      <FieldError message={rowErr?.quantity?.message} />
                    </div>

                    <div>
                      <Label>Cut</Label>
                      <Input
                        placeholder="Excellent"
                        {...register(`gemstones.${index}.cut` as const)}
                      />
                    </div>

                    <div>
                      <Label>Clarity</Label>
                      <Input
                        placeholder="VS1"
                        {...register(`gemstones.${index}.clarity` as const)}
                      />
                    </div>

                    <div>
                      <Label>Color</Label>
                      <Input
                        placeholder="F  /  Royal Blue"
                        {...register(`gemstones.${index}.color` as const)}
                      />
                    </div>

                    <div>
                      <Label>Certificate #</Label>
                      <Input
                        placeholder="GIA 1234…"
                        {...register(`gemstones.${index}.certificate` as const)}
                      />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
}
