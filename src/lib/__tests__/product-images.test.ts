import { describe, expect, it } from "vitest";
import { getMarketplaceProvider } from "@/lib/providers";
import {
  getProductImageMeta,
  PRODUCT_IMAGE_LIST,
  PRODUCT_IMAGE_MAP,
} from "@/lib/product-images";

describe("Product image mapping (lib/product-images.ts)", () => {
  it("maps every catalog product (18) and the featured Sony WH-1000XM5 to local /produk/ files", async () => {
    const provider = getMarketplaceProvider();
    const [products, featured] = await Promise.all([
      provider.getAllProducts(),
      provider.getFeaturedCase(),
    ]);

    expect(products).toHaveLength(18);
    expect(PRODUCT_IMAGE_LIST).toHaveLength(19);

    for (const product of products) {
      const meta = getProductImageMeta(product.slug);
      expect(meta).not.toBeNull();
      expect(meta?.expectedSrc).toBe(`/produk/${product.slug}.jpg`);
      expect(meta?.expectedSrc.startsWith("http")).toBe(false);
      expect(meta?.category).toBe(product.category);
    }

    const featuredMeta = PRODUCT_IMAGE_MAP[featured.slug];
    expect(featuredMeta).toBeDefined();
    expect(featuredMeta.expectedSrc).toBe(`/produk/${featured.slug}.jpg`);
  });
});
