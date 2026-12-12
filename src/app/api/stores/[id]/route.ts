import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getMarketplaceProvider } from "@/lib/providers";

const storeIdSchema = z
  .string()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9-]+$/, "Format ID toko tidak valid.");

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const parsed = storeIdSchema.safeParse(id);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "ID toko tidak valid." },
        { status: 400 }
      );
    }

    const provider = getMarketplaceProvider();
    const detail = await provider.getStoreById(parsed.data);

    if (!detail) {
      return NextResponse.json(
        { error: "Toko tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      isDemoData: provider.isDemoData,
      ...detail,
    });
  } catch (err) {
    console.error("GET /api/stores/[id] error:", err);
    return NextResponse.json(
      { error: "Gagal memuat laporan Trust Score toko." },
      { status: 500 }
    );
  }
}
