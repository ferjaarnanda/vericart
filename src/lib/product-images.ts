import type { CategoryId } from "@/lib/engine";
import catalogEntries from "./product-images.catalog.json";
import { AVAILABLE_PRODUCT_IMAGES } from "./product-images.available";

export interface ProductImageMeta {
  slug: string;
  name: string;
  shortModel: string;
  category: CategoryId;
  targetFilename: string;
  expectedSrc: string;
  searchQuery: string;
}

export const PRODUCT_IMAGE_LIST: ProductImageMeta[] = catalogEntries.map(
  (entry) => ({
    slug: entry.slug,
    name: entry.name,
    shortModel: entry.shortModel,
    category: entry.category as CategoryId,
    targetFilename: entry.targetFilename,
    expectedSrc: `/produk/${entry.targetFilename}`,
    searchQuery: entry.searchQuery,
  })
);

export const PRODUCT_IMAGE_MAP: Readonly<Record<string, ProductImageMeta>> =
  Object.fromEntries(PRODUCT_IMAGE_LIST.map((item) => [item.slug, item]));

export function getProductImageMeta(slug: string): ProductImageMeta | null {
  return PRODUCT_IMAGE_MAP[slug] ?? null;
}

/**
 * Returns the local public path (/produk/<slug>.jpg|webp) ONLY if the file
 * exists in the build-time manifest, preventing unnecessary 404 requests.
 */
export function getAvailableProductImageSrc(slug: string): string | null {
  return AVAILABLE_PRODUCT_IMAGES[slug] ?? null;
}
