import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getMarketplaceProvider } from "@/lib/providers";
import { ProductDetailClient } from "@/components/pages/ProductDetailClient";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const provider = getMarketplaceProvider();
  const detail = await provider.getProductBySlug(slug);
  if (!detail) {
    return { title: "Produk tidak ditemukan" };
  }
  return {
    title: `${detail.product.name} — Bandingkan Total Bayar`,
    description: `Bandingkan total bayar ${detail.product.name} di Shopee dan Tokopedia lengkap dengan ongkir, biaya layanan, voucher, riwayat harga 30 hari, dan Trust Score toko.`,
  };
}

export default async function ProductDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const provider = getMarketplaceProvider();
  const detail = await provider.getProductBySlug(slug, "reguler");

  if (!detail) {
    notFound();
  }

  return <ProductDetailClient initialDetail={detail} />;
}
