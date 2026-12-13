import { Suspense } from "react";
import type { Metadata } from "next";
import { getMarketplaceProvider } from "@/lib/providers";
import { SearchClient } from "@/components/pages/SearchClient";

export const metadata: Metadata = {
  title: "Cari & Bandingkan Harga Total",
  description:
    "Cari bantalan headphone, antigores tablet, dan silikon earphone lalu bandingkan total bayar Shopee, Tokopedia, dan toko global beserta Trust Score toko.",
};

export default async function CariPage() {
  const provider = getMarketplaceProvider();
  const initialData = await provider.searchProducts({
    category: "all",
    sort: "total_asc",
    courier: "reguler",
  });

  return (
    <Suspense
      fallback={
        <div className="vc-container pt-28 pb-16 md:pt-32 md:pb-24 space-y-6">
          <div className="vc-skeleton h-10 w-64" />
          <div className="vc-skeleton h-12 w-full" />
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="vc-skeleton h-64 w-full" />
            <div className="vc-skeleton h-64 w-full" />
          </div>
        </div>
      }
    >
      <SearchClient initialData={initialData} />
    </Suspense>
  );
}
