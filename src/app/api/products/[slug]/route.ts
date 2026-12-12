import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getMarketplaceProvider } from "@/lib/providers";

const slugSchema = z
  .string()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9-]+$/, "Format slug produk tidak valid.");

const querySchema = z.object({
  courier: z
    .enum(["reguler", "hemat", "next_day"])
    .optional()
    .default("reguler"),
});

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const slugParsed = slugSchema.safeParse(slug);
    if (!slugParsed.success) {
      return NextResponse.json(
        { error: "Slug produk tidak valid." },
        { status: 400 }
      );
    }

    const queryParsed = querySchema.safeParse(
      Object.fromEntries(request.nextUrl.searchParams.entries())
    );
    if (!queryParsed.success) {
      return NextResponse.json(
        { error: "Pilihan kurir tidak valid." },
        { status: 400 }
      );
    }

    const provider = getMarketplaceProvider();
    const detail = await provider.getProductBySlug(
      slugParsed.data,
      queryParsed.data.courier
    );

    if (!detail) {
      return NextResponse.json(
        { error: "Produk tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      isDemoData: provider.isDemoData,
      ...detail,
    });
  } catch (err) {
    console.error("GET /api/products/[slug] error:", err);
    return NextResponse.json(
      { error: "Gagal memuat detail produk." },
      { status: 500 }
    );
  }
}
