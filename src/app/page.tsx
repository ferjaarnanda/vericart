import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  CATEGORY_LABELS,
  formatRatingId,
  formatRupiah,
  MARKETPLACE_LABELS,
  type CategoryId,
} from "@/lib/engine";
import { getMarketplaceProvider } from "@/lib/providers";
import { SearchBoxWithAutocomplete } from "@/components/ui/SearchBoxWithAutocomplete";
import { HeroComparisonCard } from "@/components/pages/HeroComparisonCard";
import { ReceiptBreakdown } from "@/components/ui/ReceiptBreakdown";
import { TrustScoreRing } from "@/components/ui/TrustScoreRing";
import { TrustScoreBadge } from "@/components/ui/TrustScoreBadge";

const QUICK_CATEGORIES: Array<{ id: CategoryId; label: string }> = [
  { id: "bantalan-headphone", label: CATEGORY_LABELS["bantalan-headphone"] },
  { id: "antigores-tablet", label: CATEGORY_LABELS["antigores-tablet"] },
  { id: "silikon-earphone", label: CATEGORY_LABELS["silikon-earphone"] },
];

const STEPS = [
  {
    num: "01",
    title: "Cari aksesori atau masukkan penawaranmu",
    body: "Telusuri 18 produk aksesori elektronik di Shopee dan Tokopedia, atau masukkan dua penawaran dari toko mana saja lewat fitur Bandingkan Sendiri.",
  },
  {
    num: "02",
    title: "Hitung biaya akhir sampai checkout",
    body: "Ongkir, biaya layanan, voucher, hingga estimasi pungutan impor toko global dijumlahkan menjadi satu angka total yang bisa kamu ubah langsung.",
  },
  {
    num: "03",
    title: "Periksa bukti reputasi toko",
    body: "Buka laporan toko untuk melihat rasio ulasan hampir identik, lonjakan bintang 5 dalam 2 jam, dan tema keluhan pembeli sebelum checkout.",
  },
];

const FAQS = [
  {
    q: "Kenapa harga etalase termurah sering bukan total bayar termurah?",
    a: "Toko lintas negara sering menampilkan harga barang yang tampak jauh lebih murah, tetapi ongkir internasional dan estimasi pungutan impor membuat total akhirnya lebih mahal. Di dalam negeri pun, harga etalase tipis di bawah batas gratis ongkir atau syarat voucher bisa berakhir lebih mahal Rp20.000–Rp30.000 saat checkout.",
  },
  {
    q: "Bagaimana Trust Score menilai toko yang ratingnya 4,9 bintang?",
    a: "Rating bintang mudah terdongkrak oleh ulasan singkat berulang atau kiriman ulasan serentak dalam waktu singkat. VeriCart menghitung tiga komponen terpisah: Konsistensi Ulasan (40%), Sentimen Media Sosial di X, TikTok, dan Instagram dengan penalti sampel kecil (35%), serta Riwayat Toko (25%). Jika riwayat toko belum tersedia, skor ditandai belum lengkap.",
  },
  {
    q: "Apakah VeriCart gratis digunakan? Dari mana pemasukannya?",
    a: "VeriCart dimulai dari paket Gratis (Rp0) untuk semua pembeli daring. Pemasukan berasal dari komisi afiliasi tautan pembelian, slot iklan terpisah untuk toko terverifikasi, serta paket Plus. Baik komisi afiliasi maupun iklan tidak pernah mengubah urutan harga total ataupun Trust Score.",
  },
  {
    q: "Apakah VeriCart meminta alamat pengiriman untuk menghitung ongkir?",
    a: "Tidak. VeriCart tidak pernah meminta alamat rumah atau akun marketplace kamu. Di halaman produk dan Bandingkan Sendiri, kamu cukup mengetik angka ongkir atau voucher sesuai yang kamu lihat di aplikasi, dan total dihitung langsung di browser.",
  },
];

function extractLedgerFigure(label: string): string {
  const match = label.match(/\d+(?:[.,]\d+)?%?/);
  return match ? match[0] : "!";
}

export default async function HomePage() {
  const provider = getMarketplaceProvider();

  const [featuredCase, trapProduct, caseBStore, sponsoredStore] =
    await Promise.all([
      provider.getFeaturedCase(),
      provider.getProductBySlug("bantalan-sony-wh1000xm4", "reguler"),
      provider.getStoreById("toko-bintangjaya-gadget"),
      provider.getStoreById("toko-suaraprima-official"),
    ]);

  if (!trapProduct || !caseBStore || !sponsoredStore) {
    throw new Error("Showcase cases missing from provider.");
  }

  const trapCheapestListed =
    trapProduct.offers.find(
      (o) => o.offer.id === trapProduct.cheapestListedOfferId
    ) ?? trapProduct.offers[0];
  const trapBestTotal =
    trapProduct.offers.find(
      (o) => o.offer.id === trapProduct.cheapestTotalOfferId
    ) ?? trapProduct.offers[0];

  const trapListedGap =
    trapBestTotal.cost.listedPrice - trapCheapestListed.cost.listedPrice;
  const trapTotalSavings =
    trapCheapestListed.cost.totalPrice - trapBestTotal.cost.totalPrice;

  return (
    <div>
      {/* 1. HERO DIRECTLY OVER FIXED WALLPAPER */}
      <section className="pt-[100px] pb-16 sm:pt-[124px] md:pt-[156px] md:pb-24">
        <div className="vc-container">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-16 xl:gap-20 lg:items-center">
            <div className="lg:col-span-6 min-w-0">
              <p className="text-[14px] font-normal text-white/80">
                Shopee, Tokopedia, dan toko global · Bandingkan biaya akhir sebelum checkout
              </p>

              <h1 className="mt-3 sm:mt-4 text-[34px] sm:text-[46px] lg:text-[54px] font-bold leading-[1.1] tracking-[-0.02em] text-white">
                Harga etalase termurah sering bukan total bayar termurah.
              </h1>

              <p className="mt-4 sm:mt-6 max-w-[52ch] text-[15px] sm:text-[16px] font-normal leading-[1.6] text-white/85">
                VeriCart menghitung biaya akhir sebenarnya—harga barang, ongkir, biaya layanan,
                voucher, hingga estimasi pungutan impor toko global—sekaligus menilai reputasi toko
                agar kamu tidak terjebak rating 4,9 yang ulasannya seragam.
              </p>

              <div className="mt-6 sm:mt-8">
                <SearchBoxWithAutocomplete
                  variant="glass"
                  buttonLabel="Bandingkan"
                  placeholder="Cari bantalan XM5, antigores iPad, silikon..."
                />
              </div>

              <div className="mt-4 sm:mt-5 flex flex-wrap items-center gap-2">
                {QUICK_CATEGORIES.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/cari?category=${cat.id}`}
                    className="vc-control-lift vc-control-outline inline-flex min-h-[38px] items-center rounded-full bg-vc-white/80 px-4 py-1.5 text-[13px] font-medium text-vc-ink hover:bg-vc-white"
                  >
                    {cat.label}
                  </Link>
                ))}
                <Link
                  href="/bandingkan"
                  className="vc-control-lift inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-vc-blue-dark bg-vc-blue px-4 py-1.5 text-[13px] font-medium text-vc-white hover:bg-vc-blue-hover"
                >
                  <span>Bandingkan sendiri</span>
                  <ArrowRight size={13} strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 min-w-0">
              <HeroComparisonCard featuredCase={featuredCase} />
            </div>
          </div>
        </div>
      </section>

      {/* 2. CARA KERJA: 3 large numerals separated by hairlines, NO cards */}
      <section aria-labelledby="how-heading" className="py-16 md:py-24">
        <div className="vc-container space-y-12">
          <div className="max-w-2xl space-y-2">
            <p className="text-[14px] font-normal text-white/80">Cara kerja</p>
            <h2
              id="how-heading"
              className="text-[28px] sm:text-[36px] font-bold leading-[1.15] tracking-[-0.02em] text-white"
            >
              Tiga langkah sebelum kamu klik checkout
            </h2>
          </div>

          <ol className="grid divide-y divide-white/25 border-y border-white/25 md:grid-cols-3 md:divide-x md:divide-y-0">
            {STEPS.map((step, idx) => (
              <li
                key={step.num}
                className={`py-8 md:py-10 space-y-3 ${
                  idx === 0
                    ? "md:pr-10"
                    : idx === 1
                      ? "md:px-10"
                      : "md:pl-10"
                }`}
              >
                <span className="font-num block text-[42px] sm:text-[48px] font-bold leading-none text-white">
                  {step.num}
                </span>
                <h3 className="pt-2 text-[18px] font-bold leading-snug text-white">
                  {step.title}
                </h3>
                <p className="text-[15px] font-normal leading-[1.6] text-white/80">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 3. KASUS NYATA */}
      <section
        id="kasus-nyata"
        aria-labelledby="cases-heading"
        className="py-16 md:py-24"
      >
        <div className="vc-container space-y-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl space-y-2">
              <p className="text-[14px] font-normal text-white/80">Kasus nyata</p>
              <h2
                id="cases-heading"
                className="text-[28px] sm:text-[36px] font-bold leading-[1.15] tracking-[-0.02em] text-white"
              >
                Ketika harga etalase murah dan bintang 4,9 menipu
              </h2>
            </div>
            <Link
              href="/metodologi"
              className="inline-flex min-h-[44px] items-center text-[14px] font-medium text-white underline underline-offset-4 hover:text-white/80 shrink-0"
            >
              Baca metodologi skor
            </Link>
          </div>

          {/* 3-COLUMN FEATURED CASE: Sony WH-1000XM5 in ONE panel separated by hairlines */}
          <article className="vc-panel-dense p-6 md:p-8 space-y-6">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div className="space-y-2">
                <p className="text-[13px] font-normal text-vc-gray-dark">
                  Kasus 01 · Lokal vs toko global · {featuredCase.name}
                </p>
                <h3 className="text-[22px] sm:text-[26px] font-bold leading-snug tracking-[-0.015em] text-vc-ink">
                  Etalase Amazon Global{" "}
                  <span className="font-num">Rp500.000</span> lebih murah dari Shopee Mall, tetapi
                  total bayar{" "}
                  <span className="font-num">Rp283.000</span> lebih mahal
                </h3>
                <p className="text-[14px] font-normal text-vc-gray-dark max-w-[68ch]">
                  {featuredCase.subtitle} Pungutan impor dan ongkir lintas negara membalik urutan
                  harga sepenuhnya.
                </p>
              </div>
              <Link
                href="/bandingkan?preset=sony-xm5"
                className="vc-btn-secondary px-5 text-[14px] shrink-0"
              >
                <span>Uji angka ini di Bandingkan Sendiri</span>
                <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>

            <div className="grid divide-y divide-vc-hairline border-y border-vc-hairline lg:grid-cols-3 lg:divide-x lg:divide-y-0">
              {featuredCase.offers.map((entry, idx) => {
                const minFeaturedTotal = Math.min(
                  ...featuredCase.offers.map((o) => o.cost.totalPrice)
                );
                const isLowest = entry.cost.totalPrice === minFeaturedTotal;
                const roleLabel = isLowest
                  ? "Total terendah"
                  : entry.marketplace === "global"
                    ? "Etalase termurah"
                    : "Alternatif resmi";

                return (
                  <div
                    key={entry.id}
                    className={`min-w-0 py-5 lg:py-6 flex flex-col justify-between space-y-5 ${
                      idx === 0
                        ? "lg:pr-6"
                        : idx === 1
                          ? "lg:px-6"
                          : "lg:pl-6"
                    }`}
                  >
                    <div className="space-y-1.5">
                      <p className="text-[12px] font-normal text-vc-gray-dark">
                        {roleLabel} · {MARKETPLACE_LABELS[entry.marketplace]}
                      </p>
                      <p className="text-[16px] font-bold text-vc-ink">
                        {entry.storeName}
                      </p>
                      <p className="text-[12px] font-normal text-vc-gray-dark">
                        {entry.badge} · {entry.city}
                      </p>
                    </div>

                    <ReceiptBreakdown
                      cost={entry.cost}
                      highlightLowest={isLowest}
                      compact
                    />
                  </div>
                );
              })}
            </div>
          </article>

          {/* SIDE-BY-SIDE REPORT FIGURE: Cost Breakdown (left) + Store Reputation Evidence (right) */}
          <div
            id="report-figure"
            className="grid gap-6 lg:grid-cols-12 lg:items-stretch"
          >
            {/* Left (7 cols): Domestic Rp30.000 listed-price trap receipt breakdown */}
            <article className="vc-panel-dense p-6 md:p-8 lg:col-span-7 flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <p className="text-[13px] font-normal text-vc-gray-dark">
                  Kasus 02 · Jebakan harga etalase lokal
                </p>
                <h3 className="text-[22px] sm:text-[24px] font-bold leading-snug tracking-[-0.015em] text-vc-ink">
                  Etalase{" "}
                  <span className="font-num">{formatRupiah(trapListedGap)}</span> lebih
                  murah, tetapi total bayar lebih mahal{" "}
                  <span className="font-num">{formatRupiah(trapTotalSavings)}</span>
                </h3>
                <p className="text-[14px] font-normal text-vc-gray-dark">
                  Rincian struk untuk{" "}
                  <span className="font-medium text-vc-ink">
                    {trapProduct.product.name}
                  </span>{" "}
                  dengan kurir Reguler.
                </p>
              </div>

              <div className="grid divide-y divide-vc-hairline border-y border-vc-hairline sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                <div className="min-w-0 py-5 sm:py-6 sm:pr-6 space-y-4">
                  <div className="space-y-1">
                    <p className="text-[12px] font-normal text-vc-gray-dark">
                      Etalase termurah ·{" "}
                      {MARKETPLACE_LABELS[trapCheapestListed.offer.marketplace]}
                    </p>
                    <p className="text-[15px] font-bold text-vc-ink">
                      {trapCheapestListed.store.name}
                    </p>
                  </div>
                  <ReceiptBreakdown
                    cost={trapCheapestListed.cost}
                    showNotes
                    compact
                  />
                </div>

                <div className="min-w-0 py-5 sm:py-6 sm:pl-6 space-y-4">
                  <div className="space-y-1">
                    <p className="text-[12px] font-normal text-vc-gray-dark">
                      Total terendah ·{" "}
                      {MARKETPLACE_LABELS[trapBestTotal.offer.marketplace]}
                    </p>
                    <p className="text-[15px] font-bold text-vc-ink">
                      {trapBestTotal.store.name}
                    </p>
                  </div>
                  <ReceiptBreakdown
                    cost={trapBestTotal.cost}
                    highlightLowest
                    showNotes
                    compact
                  />
                </div>
              </div>

              <div>
                <Link
                  href={`/produk/${trapProduct.product.slug}`}
                  className="vc-btn-primary px-6 text-[14px]"
                >
                  Buka detail perbandingan
                </Link>
              </div>
            </article>

            {/* Right (5 cols): Store Reputation Evidence (4.9-star store with Trust Score 15) */}
            <article className="vc-panel-dense p-6 md:p-8 lg:col-span-5 flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <p className="text-[13px] font-normal text-vc-gray-dark">
                  Kasus 03 · Bukti reputasi toko
                </p>
                <h3 className="text-[22px] sm:text-[24px] font-bold leading-snug tracking-[-0.015em] text-vc-ink">
                  Rating{" "}
                  <span className="font-num">
                    {formatRatingId(caseBStore.trust.consistency.averageRating)}
                  </span>{" "}
                  bintang, tetapi Trust Score rendah
                </h3>
              </div>

              <div className="flex flex-col items-center gap-5 py-2 sm:flex-row sm:items-center">
                <TrustScoreRing
                  score={caseBStore.trust.score}
                  band={caseBStore.trust.band}
                  bandLabel={caseBStore.trust.bandLabel}
                  size={128}
                />
                <div className="space-y-1 text-center sm:text-left">
                  <p className="text-[18px] font-bold text-vc-ink">
                    {caseBStore.store.name}
                  </p>
                  <p className="font-num text-[14px] font-normal text-vc-gray-dark">
                    Rating {formatRatingId(caseBStore.trust.consistency.averageRating)} (
                    {caseBStore.trust.consistency.totalReviews} ulasan) ·{" "}
                    {MARKETPLACE_LABELS[caseBStore.store.marketplace]}
                  </p>
                  <p className="text-[13px] font-normal text-vc-gray-dark">
                    Menjual Bantalan Headphone Sony WH-1000XM5 · Usia{" "}
                    {caseBStore.store.joinedMonthsAgo} bulan
                  </p>
                </div>
              </div>

              <ul className="divide-y divide-vc-hairline border-y border-vc-hairline">
                {caseBStore.trust.flags.slice(0, 3).map((flag) => {
                  const figure = extractLedgerFigure(flag.label);
                  return (
                    <li key={flag.code} className="flex items-start gap-4 py-4">
                      <span className="font-num w-[68px] shrink-0 text-[28px] font-bold leading-none text-vc-ink">
                        {figure}
                      </span>
                      <div className="min-w-0 space-y-1">
                        <p className="text-[14px] font-medium leading-snug text-vc-ink">
                          {flag.label}
                        </p>
                        <p className="text-[13px] font-normal leading-snug text-vc-gray-dark">
                          {flag.detail}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div>
                <Link
                  href={`/toko/${caseBStore.store.id}`}
                  className="vc-btn-secondary w-full px-5 text-[14px]"
                >
                  <span>Periksa audit {caseBStore.store.name}</span>
                  <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 4. VISUALLY SEPARATED SPONSORED STORE SLOT ("Iklan") */}
      <section aria-label="Slot iklan toko terverifikasi" className="py-4 md:py-6">
        <div className="vc-container">
          <aside className="vc-panel p-6 md:p-8 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center rounded-full border-[1.5px] border-dashed border-vc-ink bg-vc-white px-3 py-0.5 text-[12px] font-medium text-vc-ink">
                  Iklan
                </span>
                <TrustScoreBadge
                  score={sponsoredStore.trust.score}
                  band={sponsoredStore.trust.band}
                  bandLabel={sponsoredStore.trust.bandLabel}
                />
                <span className="text-[13px] font-normal text-vc-gray-dark">
                  {MARKETPLACE_LABELS[sponsoredStore.store.marketplace]} ·{" "}
                  {sponsoredStore.store.city}
                </span>
              </div>

              <h2 className="text-[20px] font-bold text-vc-ink">
                {sponsoredStore.store.name} — Aksesori audio & bantalan pengganti resmi
              </h2>
              <p className="text-[14px] font-normal text-vc-gray-dark">
                Gratis ongkir mulai Rp120.000 dan garansi tukar ukuran 14 hari untuk pembeli.{" "}
                <span className="font-medium text-vc-ink">
                  Iklan tidak memengaruhi Trust Score.
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href={`/toko/${sponsoredStore.store.id}`}
                className="vc-btn-secondary px-5 text-[14px]"
              >
                <span>Lihat audit toko</span>
                <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {/* 5. FAQ: Native <details> inside ONE frosted panel, ink questions & rotated chevron */}
      <section aria-labelledby="faq-heading" className="py-16 md:py-24">
        <div className="vc-container">
          <div className="vc-panel-dense p-6 md:p-10">
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="lg:col-span-4 space-y-3">
                <p className="text-[13px] font-normal text-vc-gray-dark">
                  Pertanyaan umum
                </p>
                <h2
                  id="faq-heading"
                  className="text-[26px] sm:text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-vc-ink"
                >
                  Yang sering ditanyakan sebelum memakai VeriCart
                </h2>
                <p className="text-[14px] font-normal leading-[1.6] text-vc-gray-dark">
                  Ingin melihat bobot dan formula lengkapnya?{" "}
                  <Link
                    href="/metodologi"
                    className="font-medium text-vc-blue hover:underline"
                  >
                    Buka halaman Metodologi
                  </Link>
                  .
                </p>
              </div>

              <div className="vc-faq-list lg:col-span-8">
                {FAQS.map((faq, idx) => (
                  <details key={faq.q} open={idx === 0}>
                    <summary>{faq.q}</summary>
                    <div className="pb-5 pr-6 text-[15px] font-normal leading-[1.6] text-vc-gray-dark">
                      {faq.a}
                    </div>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. CLOSING FROSTED PANEL BEFORE FOOTER */}
      <section aria-labelledby="cta-heading" className="py-8 md:py-12">
        <div className="vc-container">
          <div className="vc-panel p-8 md:p-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-[52ch] space-y-2">
              <h2
                id="cta-heading"
                className="text-[26px] sm:text-[32px] font-bold leading-[1.15] tracking-[-0.02em] text-vc-ink"
              >
                Cek biaya akhir sebelum kamu checkout hari ini.
              </h2>
              <p className="text-[15px] font-normal leading-[1.6] text-vc-gray-dark">
                Bandingkan 18 produk aksesori di Shopee dan Tokopedia secara gratis (Rp0), atau
                hitung dua penawaran pilihanmu sendiri.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link href="/cari" className="vc-btn-primary px-6 text-[14px]">
                Mulai cari produk
              </Link>
              <Link
                href="/bandingkan"
                className="vc-btn-secondary px-6 text-[14px]"
              >
                Bandingkan sendiri
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
