import { type NextRequest } from "next/server";
import bwipjs from "bwip-js";
import { createClient } from "@/lib/supabase/server";

// bwip-js needs the Node runtime (it uses Buffers, not the edge canvas).
export const runtime = "nodejs";

/**
 * GET /api/barcode/[unitId]?format=png|svg
 * Looks up the unit's barcode (RLS-guarded by the caller's session) and renders
 * a crisp Code128 symbol. Always black-on-white — barcodes must be high
 * contrast on a light background to scan reliably, regardless of app theme.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ unitId: string }> }
) {
  const { unitId } = await params;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("inventory_units")
    .select("barcode")
    .eq("id", unitId)
    .single();

  if (error || !data) {
    return new Response("Unit not found", { status: 404 });
  }

  const url = new URL(_req.url);
  const format = url.searchParams.get("format") === "svg" ? "svg" : "png";

  const options = {
    bcid: "code128",
    text: data.barcode,
    scale: 3,
    height: 12,
    includetext: true,
    textxalign: "center" as const,
    textsize: 9,
    paddingwidth: 10,
    paddingheight: 6,
    backgroundcolor: "FFFFFF",
  };

  const cacheHeaders = {
    "Cache-Control": "public, max-age=31536000, immutable",
  };

  try {
    if (format === "svg") {
      const svg = bwipjs.toSVG(options);
      return new Response(svg, {
        headers: { "Content-Type": "image/svg+xml", ...cacheHeaders },
      });
    }
    const png = await bwipjs.toBuffer(options);
    return new Response(png, {
      headers: { "Content-Type": "image/png", ...cacheHeaders },
    });
  } catch {
    return new Response("Barcode render error", { status: 500 });
  }
}
