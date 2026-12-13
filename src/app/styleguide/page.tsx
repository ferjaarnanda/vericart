import type { Metadata } from "next";
import Image from "next/image";
import { Bell, ChevronDown, Heart, Search } from "lucide-react";
import { getMarketplaceProvider } from "@/lib/providers";
import { TrustScoreBadge } from "@/components/ui/TrustScoreBadge";
import { TrustScoreRing } from "@/components/ui/TrustScoreRing";
import { ReceiptBreakdown } from "@/components/ui/ReceiptBreakdown";
import { LockedFeature } from "@/components/ui/LockedFeature";
import { ProductImage } from "@/components/ui/ProductImage";
import { formatRupiah } from "@/lib/engine";

export const metadata: Metadata = {
  title: "Styleguide",
  robots: {
    index: false,
    follow: false,
  },
};

const SWATCHES = [
  { name: "Ink", hex: "#131415", bg: "#131415", dark: true },
  { name: "Gray Dark", hex: "#4B5666", bg: "#4B5666", dark: true },
  { name: "Gray", hex: "#767A8C", bg: "#767A8C", dark: true },
  { name: "Gray Light", hex: "#DBE1E8", bg: "#DBE1E8", dark: false },
  { name: "Blue Primary", hex: "#1153ED", bg: "#1153ED", dark: true },
  { name: "Dark Blue", hex: "#03369D", bg: "#03369D", dark: true },
  { name: "Light Blue", hex: "#C9D9FF", bg: "#C9D9FF", dark: false },
  { name: "White", hex: "#FFFFFF", bg: "#FFFFFF", dark: false },
];

const TYPE_SCALE = [
  { label: "Display 52 / 700", size: "52px", weight: "font-bold", sample: "VeriCart: Belanja lebih cerdas" },
  { label: "Heading 34 / 700", size: "34px", weight: "font-bold", sample: "Cari & bandingkan harga total" },
  { label: "Section 28 / 700", size: "28px", weight: "font-bold", sample: "Rp126.000 · Total bayar terendah" },
  { label: "Title 22 / 700", size: "22px", weight: "font-bold", sample: "Bantalan Ear Pad Sony WH-1000XM4" },
  { label: "Lead 16 / 500", size: "16px", weight: "font-medium", sample: "Harga etalase termurah sering bukan total bayar termurah." },
  { label: "Body 14 / 400", size: "14px", weight: "font-normal", sample: "Ongkir, biaya layanan, estimasi pungutan impor, dan syarat voucher dihitung langsung." },
  { label: "Caption 12 / 400", size: "12px", weight: "font-normal", sample: "Plus Jakarta Sans · tabular-nums · 12 / 14 / 16 / 22 / 28 / 34 / 52" },
];

export default async function StyleguidePage() {
  const provider = getMarketplaceProvider();
  const sampleDetail = await provider.getProductBySlug("bantalan-sony-wh1000xm4", "reguler");
  const bestOffer = sampleDetail?.offers[0];

  return (
    <div className="vc-container vc-page-top pb-24 space-y-10">
      <header className="space-y-2">
        <h1 className="text-[34px] md:text-[42px] font-bold tracking-[-0.02em] leading-[1.12] text-white">
          VeriCart Styleguide
        </h1>
        <p className="text-[15px] text-white/80">
          Token warna, skala tipografi Plus Jakarta Sans (400/500/700), kontrol, Trust Score, dan pola komponen.
        </p>
      </header>

      {/* 1. Logos */}
      <section className="vc-panel-dense p-6 md:p-8 space-y-5">
        <h2 className="text-[22px] font-bold text-vc-ink">Logo</h2>
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-[20px] bg-white p-6 flex flex-col items-start justify-between gap-4 border border-vc-hairline">
            <Image src="/icon/logo.svg" alt="VeriCart logo" width={144} height={36} className="h-9 w-auto" />
            <span className="text-[12px] text-vc-gray-dark">/icon/logo.svg (light surface)</span>
          </div>
          <div className="rounded-[20px] bg-[#031E5A] p-6 flex flex-col items-start justify-between gap-4">
            <Image src="/icon/logo-dark.svg" alt="VeriCart logo dark" width={144} height={36} className="h-9 w-auto" />
            <span className="text-[12px] text-white/80">/icon/logo-dark.svg (dark surface)</span>
          </div>
          <div className="rounded-[20px] bg-white p-6 flex flex-col items-start justify-between gap-4 border border-vc-hairline">
            <Image src="/icon/logo-mark.svg" alt="VeriCart mark" width={36} height={36} className="h-9 w-9" />
            <span className="text-[12px] text-vc-gray-dark">/icon/logo-mark.svg (mark only)</span>
          </div>
        </div>
      </section>

      {/* 2. Colours */}
      <section className="vc-panel-dense p-6 md:p-8 space-y-5">
        <h2 className="text-[22px] font-bold text-vc-ink">Warna</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {SWATCHES.map((s) => (
            <div key={s.hex} className="space-y-2">
              <div
                className="h-20 rounded-[16px] border border-vc-hairline flex items-end p-3"
                style={{ backgroundColor: s.bg }}
              >
                <span className={`font-num text-[12px] font-medium ${s.dark ? "text-white" : "text-vc-ink"}`}>
                  {s.hex}
                </span>
              </div>
              <p className="text-[13px] font-medium text-vc-ink">{s.name}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Type scale */}
      <section className="vc-panel-dense p-6 md:p-8 space-y-5">
        <h2 className="text-[22px] font-bold text-vc-ink">Tipografi — Plus Jakarta Sans (400 / 500 / 700)</h2>
        <div className="divide-y divide-vc-hairline">
          {TYPE_SCALE.map((t) => (
            <div key={t.label} className="py-4 flex flex-col gap-1">
              <span className="text-[12px] font-medium text-vc-gray-dark">{t.label}</span>
              <p
                className={`font-num text-vc-ink leading-[1.2] tracking-[-0.02em] ${t.weight}`}
                style={{ fontSize: t.size }}
              >
                {t.sample}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Controls: Buttons, Input, Search Box, Chips, Segmented Control */}
      <section className="vc-panel-dense p-6 md:p-8 space-y-6">
        <h2 className="text-[22px] font-bold text-vc-ink">Tombol & Kontrol</h2>

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="vc-btn-primary px-6 text-[14px]">
            Tombol Primer
          </button>
          <button type="button" className="vc-btn-secondary px-6 text-[14px]">
            Tombol Sekunder
          </button>
          <button type="button" disabled className="vc-btn-secondary px-6 text-[14px] opacity-45 cursor-not-allowed">
            Nonaktif
          </button>
          <button
            type="button"
            className="vc-btn-secondary px-6 text-[14px]"
            style={{ outline: "2px solid #1153ED", outlineOffset: "2px" }}
          >
            Fokus Keyboard
          </button>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor="sg-input" className="text-[13px] font-medium text-vc-ink">
              Input Teks
            </label>
            <input
              id="sg-input"
              type="text"
              readOnly
              value="Bantalan Ear Pad Sony WH-1000XM4"
              className="vc-input min-h-[46px] w-full px-5 text-[14px]"
            />
          </div>

          <div className="space-y-2">
            <span className="text-[13px] font-medium text-vc-ink block">Kotak Pencarian</span>
            <div className="vc-control-outline flex items-center gap-2 rounded-full bg-white p-1.5 pl-4">
              <Search size={18} strokeWidth={1.75} className="text-vc-gray shrink-0" aria-hidden="true" />
              <span className="flex-1 text-[14px] text-vc-gray">Cari produk, mis. bantalan XM5, antigores iPad</span>
              <span className="vc-btn-primary min-h-[38px] px-5 text-[13px]">Cari</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-vc-blue text-white border border-vc-blue-dark px-4 py-1.5 text-[13px] font-medium">
              Semua Kategori
            </span>
            <span className="vc-control-outline rounded-full bg-white/80 text-vc-ink px-4 py-1.5 text-[13px] font-medium">
              Bantalan Headphone
            </span>
            <span className="vc-control-outline rounded-full bg-white/80 text-vc-ink px-4 py-1.5 text-[13px] font-medium">
              Total Terendah
            </span>
          </div>

          <div className="vc-control-outline inline-flex rounded-full bg-white/80 p-1">
            <span className="rounded-full bg-vc-blue text-white border border-vc-blue-dark px-4 py-1.5 text-[13px] font-medium">
              Total terendah
            </span>
            <span className="rounded-full px-4 py-1.5 text-[13px] font-medium text-vc-ink">
              Trust tertinggi
            </span>
            <span className="rounded-full px-4 py-1.5 text-[13px] font-medium text-vc-ink">
              Etalase terendah
            </span>
          </div>
        </div>
      </section>

      {/* 5. Trust Score Badges & Rings */}
      <section className="vc-panel-dense p-6 md:p-8 space-y-6">
        <h2 className="text-[22px] font-bold text-vc-ink">Trust Score (4 Rentang & Cincin)</h2>
        <div className="flex flex-wrap items-center gap-3">
          <TrustScoreBadge score={88} band="terpercaya" bandLabel="Terpercaya" />
          <TrustScoreBadge score={72} band="cukup_aman" bandLabel="Cukup Aman" />
          <TrustScoreBadge score={55} band="waspada" bandLabel="Waspada" />
          <TrustScoreBadge score={15} band="berisiko" bandLabel="Berisiko" />
        </div>
        <div className="flex flex-wrap items-center gap-10 pt-2">
          <TrustScoreRing score={88} band="terpercaya" bandLabel="Terpercaya" size={140} />
          <TrustScoreRing score={15} band="berisiko" bandLabel="Berisiko" size={140} />
        </div>
      </section>

      {/* 6. Navbar Capsules (Guest & Member) */}
      <section className="space-y-4">
        <h2 className="text-[22px] font-bold text-white">Kapsul Navbar (Tamu & Anggota)</h2>
        <div className="vc-glass-nav flex h-[56px] w-full max-w-[1100px] items-center justify-between gap-4 rounded-full px-5">
          <Image src="/icon/logo.svg" alt="VeriCart" width={118} height={30} className="h-7 w-auto" />
          <div className="flex items-center gap-2 text-[14px] font-medium">
            <span className="rounded-full bg-vc-blue text-white border border-vc-blue-dark px-4 py-1.5">Beranda</span>
            <span className="px-3 py-1.5 text-vc-ink">Cari</span>
            <span className="px-3 py-1.5 text-vc-ink">Metodologi</span>
            <span className="px-3 py-1.5 text-vc-ink">Paket</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="vc-btn-secondary min-h-[36px] px-4 text-[13px]">Masuk</span>
            <span className="vc-btn-primary min-h-[36px] px-4 text-[13px]">Daftar</span>
          </div>
        </div>

        <div className="vc-glass-nav flex h-[56px] w-full max-w-[1100px] items-center justify-between gap-4 rounded-full px-5">
          <Image src="/icon/logo.svg" alt="VeriCart" width={118} height={30} className="h-7 w-auto" />
          <div className="flex items-center gap-2 text-[14px] font-medium">
            <span className="rounded-full bg-vc-blue text-white border border-vc-blue-dark px-4 py-1.5">Dashboard</span>
            <span className="px-3 py-1.5 text-vc-ink">Cari</span>
            <span className="px-3 py-1.5 text-vc-ink">Bandingkan</span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-vc-ink">
              Favorit <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-vc-blue text-[11px] font-bold text-white px-1.5">3</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-vc-ink">
              <Bell size={14} strokeWidth={1.75} aria-hidden="true" /> Pantauan
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-vc-blue text-[11px] font-bold text-white px-1.5">1</span>
            </span>
          </div>
          <span className="vc-control-outline inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3.5 py-1.5 text-[13px] font-medium text-vc-ink">
            F · Gratis <ChevronDown size={14} strokeWidth={1.75} aria-hidden="true" />
          </span>
        </div>
      </section>

      {/* 7. Outline Panel (Float), Result Row, Receipt, Locked Feature */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="vc-panel p-6 md:p-8 space-y-4">
          <h2 className="text-[20px] font-bold text-vc-ink">Panel Preset Aktif (float) & Baris Hasil</h2>
          {sampleDetail && bestOffer && (
            <div className="border-t border-vc-hairline pt-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <ProductImage
                  slug={sampleDetail.product.slug}
                  alt={sampleDetail.product.name}
                  category={sampleDetail.product.category}
                  size="md"
                  priority
                />
                <div className="min-w-0 space-y-1">
                  <p className="text-[15px] font-bold text-vc-ink truncate">
                    {sampleDetail.product.name}
                  </p>
                  <p className="text-[12px] text-vc-gray-dark">
                    {bestOffer.store.name} · Tokopedia
                  </p>
                  <TrustScoreBadge
                    score={bestOffer.store.trustScore}
                    band={bestOffer.store.trustBand}
                    bandLabel={bestOffer.store.trustBandLabel}
                  />
                </div>
              </div>
              <div className="shrink-0 flex items-center gap-2">
                <div className="text-right">
                  <p className="font-num text-[22px] font-bold text-vc-blue leading-tight">
                    {formatRupiah(bestOffer.cost.totalPrice)}
                  </p>
                  <p className="font-num text-[12px] text-vc-gray-dark">
                    etalase {formatRupiah(bestOffer.cost.listedPrice)}
                  </p>
                </div>
                <span className="vc-control-outline inline-flex h-10 w-10 items-center justify-center rounded-full bg-white">
                  <Heart size={16} strokeWidth={1.75} className="text-vc-ink" aria-hidden="true" />
                </span>
                <span className="vc-btn-primary min-h-[40px] px-4 text-[13px]">Detail</span>
              </div>
            </div>
          )}
        </div>

        <div className="vc-panel-dense p-6 md:p-8 space-y-4">
          <h2 className="text-[20px] font-bold text-vc-ink">Struk Rincian Biaya</h2>
          {bestOffer && <ReceiptBreakdown cost={bestOffer.cost} highlightLowest />}
        </div>
      </section>

      <section className="vc-panel-dense p-6 md:p-8 space-y-4">
        <h2 className="text-[20px] font-bold text-vc-ink">Status Fitur Terkunci (LockedFeature)</h2>
        <LockedFeature
          locked
          title="Buka detail penuh dengan Plus"
          description="Lihat seluruh sub-skor Trust Score, tema keluhan, dan riwayat 30 hari."
          ctaLabel="Buka dengan Plus"
          ctaHref="/paket"
        >
          <div className="grid grid-cols-3 gap-4 py-4">
            <div className="p-4 space-y-1">
              <p className="text-[13px] text-vc-gray-dark">Konsistensi Ulasan</p>
              <p className="font-num text-[24px] font-bold text-vc-ink">84 / 100</p>
            </div>
            <div className="p-4 space-y-1">
              <p className="text-[13px] text-vc-gray-dark">Sentimen Sosial</p>
              <p className="font-num text-[24px] font-bold text-vc-ink">78 / 100</p>
            </div>
            <div className="p-4 space-y-1">
              <p className="text-[13px] text-vc-gray-dark">Riwayat Toko</p>
              <p className="font-num text-[24px] font-bold text-vc-ink">92 / 100</p>
            </div>
          </div>
        </LockedFeature>
      </section>
    </div>
  );
}
