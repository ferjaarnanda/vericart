import type { Metadata } from "next";
import { getMarketplaceProvider } from "@/lib/providers";
import {
  DashboardClient,
  type DashboardCatalogItem,
} from "@/components/pages/DashboardClient";

export const metadata: Metadata = {
  title: "Dashboard",
  description:
    "Ringkasan pantauan target harga, kuota cek produk harian, dan daftar favorit akun VeriCart kamu.",
};

export default async function DashboardPage() {
  const provider = getMarketplaceProvider();
  const search = await provider.searchProducts({
    category: "all",
    sort: "total_asc",
    courier: "reguler",
  });

  const catalog: DashboardCatalogItem[] = search.results.map((item) => {
    const history = item.bestOffer.offer.priceHistory;
    const latest = history[history.length - 1]?.totalPrice ?? item.bestOffer.cost.totalPrice;
    const threeDaysAgo =
      history[Math.max(0, history.length - 4)]?.totalPrice ?? latest;

    return {
      slug: item.product.slug,
      name: item.product.name,
      categoryLabel: item.product.categoryLabel,
      bestTotal: item.bestOffer.cost.totalPrice,
      bestStoreName: item.bestOffer.store.name,
      bestMarketplace: item.bestOffer.offer.marketplace,
      delta3Days: latest - threeDaysAgo,
    };
  });

  return <DashboardClient catalog={catalog} />;
}
