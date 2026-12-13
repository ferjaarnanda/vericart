import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getMarketplaceProvider } from "@/lib/providers";
import type { Marketplace } from "@/lib/engine";

const searchParamsSchema = z.object({
  q: z.string().trim().max(120).optional(),
  category: z
    .enum(["all", "bantalan-headphone", "antigores-tablet", "silikon-earphone"])
    .optional()
    .default("all"),
  marketplace: z.string().optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  minTrust: z.coerce.number().int().min(0).max(100).optional(),
  freeShippingOnly: z
    .enum(["true", "false", "1", "0"])
    .optional()
    .transform((val) => val === "true" || val === "1"),
  sort: z
    .enum(["total_asc", "trust_desc", "listed_asc"])
    .optional()
    .default("total_asc"),
  courier: z
    .enum(["reguler", "hemat", "next_day"])
    .optional()
    .default("reguler"),
  suggest: z
    .enum(["true", "false", "1", "0"])
    .optional()
    .transform((val) => val === "true" || val === "1"),
  simulateError: z.enum(["1", "true"]).optional(),
});

export async function GET(request: NextRequest) {
  try {
    const rawParams = Object.fromEntries(request.nextUrl.searchParams.entries());
    const parsed = searchParamsSchema.safeParse(rawParams);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Parameter pencarian tidak valid.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const params = parsed.data;

    if (params.simulateError) {
      return NextResponse.json(
        { error: "Gagal memuat penawaran karena gangguan jaringan sementara." },
        { status: 503 }
      );
    }

    const provider = getMarketplaceProvider();

    if (params.suggest) {
      const suggestions = await provider.getSuggestions(params.q ?? "", 6);
      return NextResponse.json({
        isDemoData: provider.isDemoData,
        suggestions,
      });
    }

    let marketplaces: Marketplace[] | undefined;
    if (params.marketplace) {
      const parts = params.marketplace
        .split(",")
        .map((m) => m.trim().toLowerCase())
        .filter(
          (m): m is Marketplace =>
            m === "shopee" || m === "tokopedia" || m === "global"
        );
      if (parts.length > 0) {
        marketplaces = Array.from(new Set(parts));
      }
    }

    if (
      typeof params.minPrice === "number" &&
      typeof params.maxPrice === "number" &&
      params.minPrice > params.maxPrice
    ) {
      return NextResponse.json(
        { error: "Batas harga minimum tidak boleh lebih besar dari harga maksimum." },
        { status: 400 }
      );
    }

    const response = await provider.searchProducts({
      q: params.q,
      category: params.category,
      marketplaces,
      minPrice: params.minPrice,
      maxPrice: params.maxPrice,
      minTrust: params.minTrust,
      freeShippingOnly: params.freeShippingOnly,
      sort: params.sort,
      courier: params.courier,
    });

    return NextResponse.json({
      isDemoData: provider.isDemoData,
      ...response,
    });
  } catch (err) {
    console.error("GET /api/search error:", err);
    return NextResponse.json(
      { error: "Gagal memproses pencarian produk." },
      { status: 500 }
    );
  }
}
