import { Suspense } from "react";
import type { Metadata } from "next";
import { getMarketplaceProvider } from "@/lib/providers";
import { PantauanClient } from "@/components/pages/PantauanClient";

export const metadata: Metadata = {
  title: "Favorit",
  description:
    "Daftar produk favorit yang kamu simpan di akun VeriCart untuk dibandingkan kembali kapan saja.",
};

export default async function FavoritPage() {
  const provider = getMarketplaceProvider();
  const catalog = await provider.searchProducts({
    category: "all",
    sort: "total_asc",
    courier: "reguler",
  });

  return (
    <Suspense
      fallback={
        <div className="vc-container pt-28 pb-16 md:pt-32 md:pb-24 space-y-6">
          <div className="vc-skeleton h-10 w-64" />
          <div className="vc-skeleton h-40 w-full" />
        </div>
      }
    >
      <PantauanClient initialCatalog={catalog.results} defaultTab="favorit" />
    </Suspense>
  );
}
