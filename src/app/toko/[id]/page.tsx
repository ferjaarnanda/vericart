import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getMarketplaceProvider } from "@/lib/providers";
import { StoreCheckClient } from "@/components/pages/StoreCheckClient";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const provider = getMarketplaceProvider();
  const detail = await provider.getStoreById(id);
  if (!detail) {
    return { title: "Toko tidak ditemukan" };
  }
  return {
    title: `${detail.store.name} — Audit Trust Score (${detail.trust.score}/100)`,
    description: `Laporan Trust Score ${detail.store.name}: skor ${detail.trust.score}/100 (${detail.trust.bandLabel}), analisis pola ulasan, sentimen X/TikTok/Instagram, dan riwayat toko.`,
  };
}

export default async function StoreCheckPage({ params }: PageProps) {
  const { id } = await params;
  const provider = getMarketplaceProvider();
  const detail = await provider.getStoreById(id);

  if (!detail) {
    notFound();
  }

  return <StoreCheckClient detail={detail} />;
}
