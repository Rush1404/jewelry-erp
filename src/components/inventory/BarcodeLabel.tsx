"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface BarcodeLabelProps {
  unitId: string;
  itemName: string;
  sku?: string;
  retailPrice: number | null;
  metalType?: string | null;
}

const currency = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
});

/**
 * The printable tag is intentionally LIGHT (white card, black ink). The rest
 * of the app is dark, but a barcode must be black-on-white to scan, and tags
 * print on white stock. The @media print block isolates just this card so
 * window.print() yields a clean label with no app chrome.
 */
export function BarcodeLabel({
  unitId,
  itemName,
  sku,
  retailPrice,
  metalType,
}: BarcodeLabelProps) {
  return (
    <>
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #barcode-print-area, #barcode-print-area * { visibility: visible !important; }
          #barcode-print-area {
            position: fixed; top: 0; left: 0;
            box-shadow: none !important; border: none !important;
          }
          .no-print { display: none !important; }
        }
      `}</style>

      <div className="inline-block bg-base-800 p-4">
        {/* The actual tag — white for scannability */}
        <div
          id="barcode-print-area"
          className="w-[280px] border border-neutral-300 bg-white px-4 py-3 text-black"
        >
          <div className="text-center">
            <div className="truncate text-sm font-semibold leading-tight">
              {itemName}
            </div>
            <div className="mt-0.5 flex items-center justify-center gap-2 text-[10px] uppercase tracking-wider text-neutral-600">
              {metalType && <span>{metalType}</span>}
              {metalType && retailPrice != null && <span>·</span>}
              {retailPrice != null && (
                <span className="font-semibold text-black">
                  {currency.format(retailPrice)}
                </span>
              )}
            </div>
          </div>

          <div className="mt-2 flex justify-center">
            {/* SVG renders crisply at any print DPI */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/barcode/${unitId}?format=svg`}
              alt="Barcode"
              className="h-[56px] w-full object-contain"
            />
          </div>

          {sku && (
            <div className="mt-1 text-center text-[9px] uppercase tracking-widest text-neutral-500">
              {sku}
            </div>
          )}
        </div>

        <div className="no-print mt-4 flex justify-center">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => window.print()}
          >
            <Printer size={14} strokeWidth={1.5} />
            Print Label
          </Button>
        </div>
      </div>
    </>
  );
}
