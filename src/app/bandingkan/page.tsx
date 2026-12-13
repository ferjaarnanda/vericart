import type { Metadata } from "next";
import { getMarketplaceProvider } from "@/lib/providers";
import {
  BandingkanClient,
  type CatalogCompareEntry,
} from "@/components/pages/BandingkanClient";

export const metadata: Metadata = {
  title: "Bandingkan Sendiri",
  description:
    "Hitung dan bandingkan dua penawaran belanja daring secara langsung termasuk ongkir, biaya layanan, voucher, dan estimasi pungutan impor.",
};

export default async function BandingkanPage() {
  const provider = getMarketplaceProvider();
  const [featuredCase, allProducts] = await Promise.all([
    provider.getFeaturedCase(),
    provider.getAllProducts(),
  ]);

  const productDetails = await Promise.all(
    allProducts.map((p) => provider.getProductBySlug(p.slug, "reguler"))
  );

  const catalogEntries: CatalogCompareEntry[] = [];

  // Include featured Sony WH-1000XM5 case (two cheapest offers by total cost)
  const sortedFeatured = [...featuredCase.offers].sort(
    (a, b) => a.cost.totalPrice - b.cost.totalPrice
  );
  if (sortedFeatured.length >= 2) {
    const a = sortedFeatured[0];
    const b = sortedFeatured[1];
    const globalOffer = featuredCase.offers.find(
      (o) => o.marketplace === "global"
    );

    catalogEntries.push({
      slug: featuredCase.slug,
      name: featuredCase.name,
      categoryLabel: "Kasus Utama",
      lowestTotal: a.cost.totalPrice,
      offerA: {
        storeName: a.storeName,
        listedPrice: a.cost.listedPrice,
        shippingFee: a.cost.netShipping,
        serviceFee: a.cost.serviceFee,
        voucherDiscount: a.cost.voucherDiscount,
        importFee: a.cost.importFee,
        totalPrice: a.cost.totalPrice,
      },
      offerB: {
        storeName: b.storeName,
        listedPrice: b.cost.listedPrice,
        shippingFee: b.cost.netShipping,
        serviceFee: b.cost.serviceFee,
        voucherDiscount: b.cost.voucherDiscount,
        importFee: b.cost.importFee,
        totalPrice: b.cost.totalPrice,
      },
      globalCompareOffer: globalOffer
        ? {
            storeName: globalOffer.storeName,
            listedPrice: globalOffer.cost.listedPrice,
            shippingFee: globalOffer.cost.netShipping,
            serviceFee: globalOffer.cost.serviceFee,
            voucherDiscount: globalOffer.cost.voucherDiscount,
            importFee: globalOffer.cost.importFee,
            totalPrice: globalOffer.cost.totalPrice,
          }
        : undefined,
    });
  }

  for (const detail of productDetails) {
    if (!detail || detail.offers.length < 2) continue;
    const sorted = [...detail.offers].sort(
      (x, y) => x.cost.totalPrice - y.cost.totalPrice
    );
    const first = sorted[0];
    const second = sorted[1];
    catalogEntries.push({
      slug: detail.product.slug,
      name: detail.product.name,
      categoryLabel: detail.product.categoryLabel,
      lowestTotal: first.cost.totalPrice,
      offerA: {
        storeName: first.store.name,
        listedPrice: first.cost.listedPrice,
        shippingFee: first.cost.netShipping,
        serviceFee: first.cost.serviceFee,
        voucherDiscount: first.cost.voucherDiscount,
        importFee: first.cost.importFee,
        totalPrice: first.cost.totalPrice,
      },
      offerB: {
        storeName: second.store.name,
        listedPrice: second.cost.listedPrice,
        shippingFee: second.cost.netShipping,
        serviceFee: second.cost.serviceFee,
        voucherDiscount: second.cost.voucherDiscount,
        importFee: second.cost.importFee,
        totalPrice: second.cost.totalPrice,
      },
    });
  }

  return <BandingkanClient catalogEntries={catalogEntries} />;
}
