import Link from "next/link";
import type { Metadata } from "next";
import { getMarketplaceProvider } from "@/lib/providers";
import type { TrustBand } from "@/lib/engine";
import { TrustScoreBadge } from "@/components/ui/TrustScoreBadge";

export const metadata: Metadata = {
  title: "Metodologi Trust Score & Total Harga",
  description:
    "Penjelasan lengkap rumus Trust Score 0–100 VeriCart (40% konsistensi ulasan, 35% sentimen sosial, 25% riwayat toko), rentang kategori, batasan skor, dan kebijakan independensi afiliasi.",
};

const WEIGHT_COMPONENTS = [
  {
    name: "Konsistensi Ulasan",
    weight: "40%",
    percent: 40,
    barColor: "bg-[#1153ED]",
    measured:
      "Kealamian teks, sebaran waktu, panjang komentar, dan kewajaran distribusi bintang pada ulasan toko.",
    signals:
      "Kemiripan token Jaccard ≥ 65% antar-ulasan; lonjakan bintang 5 dalam jendela 2 jam; porsi ulasan bintang 5 ≤ 4 kata; distribusi >90% bintang 5 tanpa ulasan menengah.",
  },
  {
    name: "Sentimen Media Sosial",
    weight: "35%",
    percent: 35,
    barColor: "bg-[#4B5666]",
    measured:
      "Sebaran pembahasan toko di luar ekosistem marketplace (X, TikTok, Instagram) disertai penalti ketidakpastian untuk sampel kecil.",
    signals:
      "Rasio unggahan positif, netral, dan negatif; penyusutan skor menuju netral (50) bila sampel < 18 unggahan; penalti tambahan bila sampel < 12 unggahan.",
  },
  {
    name: "Riwayat Toko",
    weight: "25%",
    percent: 25,
    barColor: "bg-[#C9D9FF]",
    measured:
      "Stabilitas operasional penjual dari waktu ke waktu berdasarkan metrik layanan dasar.",
    signals:
      "Usia operasional toko (hingga jenuh 36 bulan); tingkat respons chat; tingkat pembatalan pesanan; status verifikasi dan jumlah pesanan selesai.",
  },
];

const SCORE_SCALE: Array<{
  band: TrustBand;
  range: string;
  label: string;
  summary: string;
}> = [
  {
    band: "berisiko",
    range: "0 – 39",
    label: "Berisiko",
    summary:
      "Indikasi kuat pola ulasan tidak wajar atau sentimen negatif dominan. Sebaiknya hindari.",
  },
  {
    band: "waspada",
    range: "40 – 59",
    label: "Waspada",
    summary:
      "Ada beberapa sinyal peringatan pada ulasan, pembatalan, atau keluhan pembeli.",
  },
  {
    band: "cukup_aman",
    range: "60 – 79",
    label: "Cukup Aman",
    summary:
      "Tidak ada anomali besar, tetapi toko bisa masih baru atau sampel sosialnya terbatas.",
  },
  {
    band: "terpercaya",
    range: "80 – 100",
    label: "Terpercaya",
    summary:
      "Ulasan alami, sentimen luar marketplace positif, dan riwayat operasional stabil.",
  },
];

const LIMITATIONS = [
  "Trust Score adalah indikator pola statistik berbasis data publik, bukan jaminan hukum atas keaslian setiap unit barang yang dikirim.",
  "Toko baru yang jujur umumnya memulai pada rentang Cukup Aman karena usia operasional masih pendek dan sampel media sosialnya sedikit.",
  "Sebelum menyelesaikan transaksi, pastikan kembali segel resmi, nomor seri garansi, dan kebijakan retur di halaman marketplace terkait.",
  "Penempatan bersponsor, kerja sama promosi, maupun besaran komisi afiliasi tidak pernah mengubah Trust Score, daftar temuan detektor, atau urutan harga total terendah.",
];

export default async function MetodologiPage() {
  const provider = getMarketplaceProvider();
  const allStores = await provider.getAllStores();

  const exampleByBand = new Map(
    SCORE_SCALE.map((s) => [
      s.band,
      allStores.find((store) => store.trustBand === s.band),
    ])
  );

  return (
    <div className="vc-container pt-[112px] pb-16 md:pt-[124px] md:pb-24 space-y-12">
      {/* Page Title directly over fixed wallpaper */}
      <header className="space-y-3 max-w-3xl">
        <p className="text-[14px] font-normal text-white/80">
          Transparansi perhitungan
        </p>
        <h1 className="text-[32px] sm:text-[42px] font-bold leading-[1.12] tracking-[-0.02em] text-white">
          Metodologi Trust Score dan Total Harga
        </h1>
        <p className="max-w-[56ch] text-[15px] font-normal leading-[1.6] text-white/85">
          Setiap angka di VeriCart dihitung menggunakan rumus terbuka, tanpa bobot tersembunyi dan
          tanpa campur tangan komisi afiliasi.
        </p>
      </header>

      {/* Main Editorial Panel: Formula + Stacked 40/35/25 Bar + 4-Column Table */}
      <section
        aria-labelledby="formula-heading"
        className="vc-panel-dense p-6 md:p-10 space-y-10"
      >
        <div className="space-y-4">
          <h2 id="formula-heading" className="text-[14px] font-medium text-vc-gray-dark">
            Rumus Trust Score (0 – 100)
          </h2>
          <p className="font-num text-[20px] sm:text-[22px] lg:text-[23px] xl:text-[24px] font-bold leading-[1.3] tracking-[-0.02em] text-vc-ink">
            Trust Score = 0,40 × Konsistensi Ulasan + 0,35 × Sentimen Media Sosial + 0,25 × Riwayat
            Toko
          </p>
        </div>

        {/* Single Stacked Horizontal Weight Bar (40 / 35 / 25) */}
        <div className="space-y-3">
          <div
            role="img"
            aria-label="Proporsi bobot Trust Score: Konsistensi Ulasan 40%, Sentimen Media Sosial 35%, Riwayat Toko 25%"
            className="flex h-4 w-full overflow-hidden rounded-full border-[1.5px] border-vc-control-border bg-vc-white"
          >
            {WEIGHT_COMPONENTS.map((comp, idx) => (
              <div
                key={comp.name}
                className={`${comp.barColor} ${idx > 0 ? "border-l border-vc-control-border" : ""}`}
                style={{ width: `${comp.percent}%` }}
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] font-normal text-vc-gray-dark">
            {WEIGHT_COMPONENTS.map((comp) => (
              <span key={comp.name} className="inline-flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`h-2.5 w-2.5 rounded-full border border-vc-control-border ${comp.barColor}`}
                />
                <span>
                  {comp.name}{" "}
                  <span className="font-num font-medium text-vc-ink">
                    {comp.weight}
                  </span>
                </span>
              </span>
            ))}
          </div>
        </div>

        {/* 4-Column Editorial Table (md+: zero clipping, <md: clean stacked rows) */}
        <div className="border-t border-vc-hairline pt-6">
          <div className="hidden md:block">
            <table className="w-full table-fixed border-collapse text-left text-[14px]">
              <caption
                id="weights-table-caption"
                className="visually-hidden"
              >
                Rincian komponen, bobot, metrik yang diukur, dan contoh sinyal Trust Score
              </caption>
              <thead className="border-b border-vc-hairline text-[13px] text-vc-gray-dark">
                <tr>
                  <th scope="col" className="w-[20%] pb-3.5 pr-4 font-medium">
                    Komponen
                  </th>
                  <th scope="col" className="w-[10%] pb-3.5 px-3 font-medium">
                    Bobot
                  </th>
                  <th scope="col" className="w-[33%] pb-3.5 px-3 font-medium">
                    Yang diukur
                  </th>
                  <th scope="col" className="w-[37%] pb-3.5 pl-3 font-medium">
                    Contoh sinyal
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-vc-hairline">
                {WEIGHT_COMPONENTS.map((comp) => (
                  <tr key={comp.name} className="align-top">
                    <th
                      scope="row"
                      className="py-4 pr-4 font-bold leading-snug text-vc-ink"
                    >
                      {comp.name}
                    </th>
                    <td className="font-num py-4 px-3 font-medium text-vc-ink whitespace-nowrap">
                      {comp.weight}
                    </td>
                    <td className="py-4 px-3 font-normal leading-[1.6] text-vc-gray-dark">
                      {comp.measured}
                    </td>
                    <td className="py-4 pl-3 font-normal leading-[1.6] text-vc-gray-dark">
                      {comp.signals}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="divide-y divide-vc-hairline md:hidden">
            {WEIGHT_COMPONENTS.map((comp) => (
              <li key={comp.name} className="py-5 first:pt-0 last:pb-0 space-y-3">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-[16px] font-bold text-vc-ink">
                    {comp.name}
                  </h3>
                  <span className="font-num shrink-0 text-[15px] font-bold text-vc-ink">
                    {comp.weight}
                  </span>
                </div>
                <dl className="space-y-2.5 text-[14px]">
                  <div>
                    <dt className="text-[12px] font-medium text-vc-gray-dark">
                      Yang diukur
                    </dt>
                    <dd className="mt-0.5 font-normal leading-[1.6] text-vc-ink">
                      {comp.measured}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12px] font-medium text-vc-gray-dark">
                      Contoh sinyal
                    </dt>
                    <dd className="mt-0.5 font-normal leading-[1.6] text-vc-gray-dark">
                      {comp.signals}
                    </dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Four Score Bands as ONE Horizontal Scale Strip (NO nested cards/boxes) */}
      <section
        aria-labelledby="scale-heading"
        className="vc-panel-dense p-6 md:p-10 space-y-6"
      >
        <div className="space-y-1">
          <h2 id="scale-heading" className="text-[22px] font-bold text-vc-ink">
            Skala kategori Trust Score
          </h2>
          <p className="text-[14px] font-normal text-vc-gray-dark">
            Empat rentang penilaian dari 0 hingga 100 beserta contoh toko nyata di katalog.
          </p>
        </div>

        {/* Single-level horizontal scale strip separated by ink hairlines */}
        <div className="grid divide-y divide-vc-hairline border-y border-vc-hairline sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          {SCORE_SCALE.map((band, idx) => {
            const exampleStore = exampleByBand.get(band.band);
            const smPadding =
              idx % 2 === 0 ? "sm:pl-0 sm:pr-5" : "sm:pl-5 sm:pr-0";
            const smBorder =
              idx % 2 === 1 ? "sm:border-l sm:border-vc-hairline" : "";
            const lgPadding =
              idx === 0
                ? "lg:pl-0 lg:pr-5"
                : idx === 3
                  ? "lg:pl-5 lg:pr-0"
                  : "lg:px-5";
            return (
              <div
                key={band.band}
                className={`flex flex-col justify-between space-y-4 py-5 lg:py-6 ${smPadding} ${smBorder} ${lgPadding} lg:border-t-0`}
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <TrustScoreBadge
                      band={band.band}
                      bandLabel={band.label}
                      size="md"
                    />
                    <span className="font-num whitespace-nowrap text-[13px] font-bold text-vc-ink">
                      {band.range}
                    </span>
                  </div>
                  <p className="text-[14px] font-normal leading-[1.6] text-vc-gray-dark">
                    {band.summary}
                  </p>
                </div>

                {exampleStore && (
                  <div className="border-t border-vc-hairline pt-3 text-[13px]">
                    <span className="block font-normal text-vc-gray">
                      Contoh toko ({exampleStore.trustScore}/100):
                    </span>
                    <Link
                      href={`/toko/${exampleStore.id}`}
                      className="font-medium text-vc-blue hover:underline"
                    >
                      {exampleStore.name}
                    </Link>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Total Price Formula + Numbered Limits & Independence List */}
      <section
        aria-labelledby="limits-heading"
        className="vc-panel-dense p-6 md:p-10 space-y-8"
      >
        <div className="space-y-3 border-b border-vc-hairline pb-8">
          <h2 className="text-[22px] font-bold text-vc-ink">
            Rumus total harga bayar
          </h2>
          <p className="font-num text-[18px] sm:text-[20px] font-bold text-vc-ink leading-relaxed">
            Total Bayar = Harga Etalase + max(0, Ongkir Kurir − Subsidi Gratis Ongkir) + Biaya
            Layanan − Voucher Aktif
          </p>
          <p className="max-w-[68ch] text-[14px] font-normal leading-[1.6] text-vc-gray-dark">
            Subsidi gratis ongkir dan voucher toko hanya diterapkan apabila harga etalase memenuhi
            syarat minimal belanja serta kurir yang dipilih termasuk dalam cakupan subsidi.
          </p>
        </div>

        <div className="space-y-4">
          <h2 id="limits-heading" className="text-[22px] font-bold text-vc-ink">
            Batasan skor dan independensi afiliasi
          </h2>
          <ol className="divide-y divide-vc-hairline border-y border-vc-hairline">
            {LIMITATIONS.map((item, idx) => (
              <li
                key={item}
                className="flex items-baseline gap-4 py-4 text-[15px] font-normal leading-[1.6] text-vc-ink"
              >
                <span className="font-num shrink-0 text-[14px] font-bold text-vc-gray-dark">
                  0{idx + 1}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}
