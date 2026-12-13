"use client";

import { useState } from "react";
import Link from "next/link";
import {
  formatDateTimeId,
  formatFullDateId,
  formatNumberId,
  formatPercent,
  formatRatingId,
  formatRupiah,
  type ComplaintThemeId,
  type FlagSeverity,
} from "@/lib/engine";
import type { StoreDetailResponse } from "@/lib/providers";
import { usePlan } from "@/lib/store/usePlanStore";
import { TrustScoreRing } from "@/components/ui/TrustScoreRing";
import { TrustScoreBadge } from "@/components/ui/TrustScoreBadge";
import { LockedFeature } from "@/components/ui/LockedFeature";

interface StoreCheckClientProps {
  detail: StoreDetailResponse;
}

const FLAG_PILL: Record<FlagSeverity, { className: string; label: string }> = {
  risk: {
    className:
      "bg-[#131415] text-white border-[1.5px] border-solid border-[rgba(19,20,21,0.85)]",
    label: "Risiko",
  },
  warn: {
    className:
      "bg-white text-[#131415] border-[1.5px] border-dashed border-[rgba(19,20,21,0.85)]",
    label: "Waspada",
  },
  info: {
    className:
      "bg-[#C9D9FF] text-[#131415] border-[1.5px] border-solid border-[rgba(19,20,21,0.85)]",
    label: "Info",
  },
  positive: {
    className:
      "bg-[#1153ED] text-white border-[1.5px] border-solid border-[rgba(19,20,21,0.85)]",
    label: "Positif",
  },
};

export function StoreCheckClient({ detail }: StoreCheckClientProps) {
  const { store, trust, socialPosts, offers } = detail;
  const { can } = usePlan();
  const canFullAudit = can("full_trust_audit");
  const historyAvailable = trust.historyAvailable;

  const suspiciousReviews = trust.consistency.annotatedReviews.filter(
    (r) => r.isSuspicious
  );

  const [reviewTab, setReviewTab] = useState<"flagged" | "all">(
    historyAvailable && suspiciousReviews.length > 0 ? "flagged" : "all"
  );
  const [selectedTheme, setSelectedTheme] = useState<ComplaintThemeId | null>(
    null
  );
  const [visibleReviewLimit, setVisibleReviewLimit] = useState(8);

  const baseReviews =
    reviewTab === "flagged" && historyAvailable
      ? suspiciousReviews
      : trust.consistency.annotatedReviews;

  const displayedReviews = selectedTheme
    ? baseReviews.filter((r) => r.complaintThemes.includes(selectedTheme))
    : baseReviews;

  const maxThemeCount = Math.max(
    1,
    ...trust.complaintThemes.map((t) => t.count)
  );

  const isHighRatingLowTrust =
    historyAvailable &&
    trust.consistency.averageRating >= 4.7 &&
    trust.score < 50;

  const subScores = [
    {
      label: "Konsistensi Ulasan",
      weight: "40%",
      score: trust.consistency.score,
      meta: `${Math.round(
        trust.consistency.nearDuplicateShare * 100
      )}% hampir identik · maks ${
        trust.consistency.maxBurstCount
      } ulasan bintang 5 / 2 jam`,
    },
    {
      label: "Sentimen Media Sosial",
      weight: "35%",
      score: trust.sentiment.score,
      meta: `${
        trust.sentiment.sampleSize
      } sampel (X, TikTok, IG) · faktor keyakinan ${formatPercent(
        trust.sentiment.confidenceFactor
      )}`,
    },
    {
      label: "Riwayat Toko",
      weight: "25%",
      score: trust.history.score,
      meta: `Usia ${store.joinedMonthsAgo} bln · respon ${store.responseRate}% · batal ${store.cancellationRate}%`,
    },
  ];

  const starLevels: Array<5 | 4 | 3 | 2 | 1> = [5, 4, 3, 2, 1];
  const firstFlag = trust.flags[0] ?? null;
  const remainingFlags = trust.flags.slice(1);

  const handleToggleTheme = (themeId: ComplaintThemeId) => {
    setSelectedTheme((prev) => (prev === themeId ? null : themeId));
    setReviewTab("all");
    setVisibleReviewLimit(8);
  };

  return (
    <div className="vc-container pt-[112px] pb-16 md:pt-[124px] md:pb-24 space-y-12">
      {/* Page Title directly over fixed wallpaper */}
      <header className="space-y-4">
        <nav
          aria-label="Breadcrumb"
          className="text-[13px] font-normal text-white/80"
        >
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/cari" className="hover:text-white hover:underline">
                Cari
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>Cek Toko</li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-medium text-white">
              {store.name}
            </li>
          </ol>
        </nav>

        <div className="space-y-2 max-w-3xl">
          <p className="text-[14px] font-normal text-white/80">
            {store.sourceLabel} · {trust.consistency.totalReviews} ulasan ·
            Diperbarui {formatFullDateId(store.updatedAt ?? "2026-12-12")}
          </p>
          <h1 className="text-[32px] sm:text-[40px] font-bold leading-[1.12] tracking-[-0.02em] text-white">
            {store.name}
          </h1>
          <p className="max-w-[58ch] text-[15px] font-normal leading-[1.6] text-white/85">
            {trust.summaryText}
          </p>
        </div>
      </header>

      {/* Main Store Audit Frosted Panel: Score & Band always free; 3 sub-scores locked for Gratis */}
      <section className="vc-panel-dense p-6 md:p-8 space-y-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
          <div className="space-y-5 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] font-normal text-vc-gray-dark">
              <span>
                Sumber:{" "}
                <span className="font-medium text-vc-ink">
                  {store.sourceLabel}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-num">
                {trust.consistency.totalReviews} ulasan dianalisis
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Diperbarui {formatFullDateId(store.updatedAt ?? "2026-12-12")}
              </span>
            </div>

            {!historyAvailable ? (
              <div className="border-y border-vc-hairline py-5 space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-full border-[1.5px] border-dashed border-[rgba(19,20,21,0.85)] bg-vc-white px-3 py-0.5 text-[12px] font-medium text-vc-ink">
                    Riwayat toko belum tersedia
                  </span>
                  <span className="text-[13px] font-medium text-vc-ink">
                    Trust Score belum lengkap
                  </span>
                </div>
                <p className="text-[14px] font-normal leading-[1.6] text-vc-gray-dark">
                  Data operasional jangka panjang toko ini (usia, tingkat balas
                  chat, dan riwayat pembatalan) belum tercatat. Halaman ini
                  hanya menampilkan sumber ulasan, jumlah ulasan yang dianalisis,
                  serta tema keluhan pembeli di bawah.
                </p>
              </div>
            ) : (
              <>
                <dl className="grid grid-cols-2 divide-y divide-vc-hairline border-y border-vc-hairline lg:grid-cols-4 lg:divide-x lg:divide-y-0">
                  <div className="py-4 pr-4 lg:py-4 lg:pr-5">
                    <dt className="text-[12px] font-normal text-vc-gray-dark">
                      Rating etalase
                    </dt>
                    <dd className="font-num mt-1 text-[20px] font-bold text-vc-ink">
                      {formatRatingId(trust.consistency.averageRating)}{" "}
                      <span className="text-[13px] font-normal text-vc-gray-dark">
                        ({trust.consistency.totalReviews})
                      </span>
                    </dd>
                  </div>
                  <div className="py-4 pl-4 border-l border-vc-hairline lg:px-5 lg:border-t-0">
                    <dt className="text-[12px] font-normal text-vc-gray-dark">
                      Usia toko
                    </dt>
                    <dd className="font-num mt-1 text-[20px] font-bold text-vc-ink">
                      {store.joinedMonthsAgo >= 12
                        ? `${Math.floor(store.joinedMonthsAgo / 12)} thn ${
                            store.joinedMonthsAgo % 12
                          } bln`
                        : `${store.joinedMonthsAgo} bln`}
                    </dd>
                  </div>
                  <div className="py-4 pr-4 lg:px-5 lg:border-t-0">
                    <dt className="text-[12px] font-normal text-vc-gray-dark">
                      Balas chat
                    </dt>
                    <dd className="font-num mt-1 text-[20px] font-bold text-vc-ink">
                      {store.responseRate}%
                    </dd>
                  </div>
                  <div className="py-4 pl-4 border-l border-vc-hairline lg:pl-5 lg:border-t-0">
                    <dt className="text-[12px] font-normal text-vc-gray-dark">
                      Tingkat batal
                    </dt>
                    <dd className="font-num mt-1 text-[20px] font-bold text-vc-ink">
                      {store.cancellationRate}%
                    </dd>
                  </div>
                </dl>

                {isHighRatingLowTrust && (
                  <div role="note" className="space-y-2">
                    <p className="text-[15px] font-bold text-vc-ink">
                      Kontras rating{" "}
                      <span className="font-num">
                        {formatRatingId(trust.consistency.averageRating)}
                      </span>{" "}
                      bintang dengan Trust Score{" "}
                      <span className="font-num">{trust.score}/100</span>
                    </p>
                    <p className="text-[14px] font-normal leading-[1.6] text-vc-gray-dark">
                      Angka bintang tinggi tidak otomatis berarti ulasan organik.
                      Mesin pendeteksi menemukan{" "}
                      <span className="font-num font-medium text-vc-ink">
                        {Math.round(trust.consistency.nearDuplicateShare * 100)}%
                        ulasan hampir identik
                      </span>
                      , lonjakan{" "}
                      <span className="font-num font-medium text-vc-ink">
                        {trust.consistency.maxBurstCount} ulasan bintang 5 dalam
                        2 jam
                      </span>
                      , serta sentimen negatif di media sosial luar marketplace.
                    </p>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Ring always free */}
          <div className="flex flex-col items-center gap-3 border-t border-vc-hairline pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10 shrink-0">
            <TrustScoreRing
              score={trust.score}
              band={trust.band}
              bandLabel={trust.bandLabel}
              size={156}
            />
            {trust.isIncomplete && (
              <span className="text-[12px] font-medium text-vc-ink">
                Skor sementara (belum lengkap)
              </span>
            )}
            <Link
              href="/metodologi"
              className="text-[13px] font-medium text-vc-blue hover:underline"
            >
              Lihat rumus perhitungan
            </Link>
          </div>
        </div>

        {/* 3 Sub-Scores: Locked for Gratis, full for Plus */}
        {historyAvailable && (
          <div className="border-t border-vc-hairline pt-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[18px] font-bold text-vc-ink">
                Rincian 3 komponen Trust Score
              </h2>
              {canFullAudit && (
                <p className="font-num text-[14px] font-normal text-vc-gray-dark">
                  0,40 × {trust.consistency.score} + 0,35 ×{" "}
                  {trust.sentiment.score} + 0,25 × {trust.history.score} ={" "}
                  <span className="font-bold text-vc-ink">{trust.score}</span>
                </p>
              )}
            </div>

            <LockedFeature
              locked={!canFullAudit}
              title="Rincian 3 sub-skor tersedia di Plus"
              description="Lihat skor Konsistensi Ulasan, Sentimen Media Sosial, dan Riwayat Toko."
              className="rounded-[18px]"
            >
              <div className="grid divide-y divide-vc-hairline border-t border-vc-hairline md:grid-cols-3 md:divide-x md:divide-y-0">
                {subScores.map((sub, idx) => (
                  <div
                    key={sub.label}
                    className={`py-5 space-y-3 ${
                      idx === 0
                        ? "md:pr-6"
                        : idx === 1
                          ? "md:px-6"
                          : "md:pl-6"
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <h3 className="text-[15px] font-medium text-vc-ink">
                          {sub.label}
                        </h3>
                        <span className="text-[12px] font-normal text-vc-gray-dark">
                          Bobot {sub.weight}
                        </span>
                      </div>
                      <span className="font-num text-[26px] font-bold leading-none text-vc-ink">
                        {sub.score}
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label={`${sub.label}: ${sub.score} dari 100`}
                      aria-valuenow={sub.score}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="h-2.5 w-full overflow-hidden rounded-full border border-vc-control-border bg-vc-white/75"
                    >
                      <div
                        className={`h-full rounded-full ${
                          sub.score >= 60 ? "bg-vc-blue" : "bg-vc-ink"
                        }`}
                        style={{ width: `${sub.score}%` }}
                      />
                    </div>
                    <p className="text-[13px] font-normal text-vc-gray-dark">
                      {sub.meta}
                    </p>
                  </div>
                ))}
              </div>
            </LockedFeature>
          </div>
        )}
      </section>

      {/* TEMA KELUHAN (Locked for Gratis, interactive filter for Plus) */}
      <section
        aria-labelledby="themes-heading"
        className="vc-panel-dense p-6 md:p-8 space-y-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h2
              id="themes-heading"
              className="text-[22px] font-bold text-vc-ink"
            >
              Tema keluhan pembeli
            </h2>
            <p className="text-[14px] font-normal text-vc-gray-dark">
              {canFullAudit
                ? "Klik salah satu tema di bawah untuk menyaring sampel ulasan yang menyebut topik tersebut."
                : "Ringkasan kategori keluhan pembeli (garansi, pengiriman, keaslian produk, kemasan, dan layanan)."}
            </p>
          </div>
          {canFullAudit && selectedTheme && (
            <button
              type="button"
              onClick={() => setSelectedTheme(null)}
              className="vc-btn-secondary min-h-[38px] px-4 text-[13px] self-start sm:self-auto"
            >
              Tampilkan semua tema
            </button>
          )}
        </div>

        <LockedFeature
          locked={!canFullAudit}
          title="Tema keluhan pembeli tersedia di Plus"
          description="Saring ulasan berdasarkan garansi, pengiriman, keaslian produk, kemasan, dan layanan."
          className="rounded-[18px]"
        >
          <ul className="divide-y divide-vc-hairline border-y border-vc-hairline">
            {trust.complaintThemes.map((theme) => {
              const active = selectedTheme === theme.id;
              const barPct =
                theme.count > 0
                  ? Math.max(8, Math.round((theme.count / maxThemeCount) * 100))
                  : 0;

              return (
                <li key={theme.id}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleToggleTheme(theme.id)}
                    className={`flex w-full items-center gap-4 py-3.5 px-2 text-left transition-colors cursor-pointer ${
                      active ? "bg-vc-blue-soft/35" : "hover:bg-vc-white/50"
                    }`}
                  >
                    <span className="w-36 sm:w-44 shrink-0 text-[14px] font-medium text-vc-ink">
                      {theme.label}
                    </span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full border border-vc-control-border bg-vc-white/75">
                      {barPct > 0 && (
                        <div
                          className={`h-full rounded-full ${
                            active ? "bg-vc-blue" : "bg-vc-ink"
                          }`}
                          style={{ width: `${barPct}%` }}
                        />
                      )}
                    </div>
                    <span className="font-num w-24 shrink-0 text-right text-[13px] font-medium text-vc-ink">
                      {theme.count} ulasan
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </LockedFeature>
      </section>

      {/* Detector Flags (1st flag free, remaining flags locked for Gratis) + Rating Distribution */}
      {historyAvailable && (
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <section
            aria-labelledby="flags-heading"
            className="vc-panel-dense min-w-0 p-6 md:p-8 lg:col-span-7 space-y-5"
          >
            <div className="space-y-1">
              <h2
                id="flags-heading"
                className="text-[22px] font-bold text-vc-ink"
              >
                Temuan detektor ({trust.flags.length})
              </h2>
              <p className="text-[14px] font-normal text-vc-gray-dark">
                {canFullAudit
                  ? "Indikator dihitung langsung dari data ulasan, sentimen sosial, dan riwayat toko."
                  : `Menampilkan temuan utama. ${remainingFlags.length} temuan lainnya tersedia di paket Plus.`}
              </p>
            </div>

            {firstFlag && (
              <div className="border-t border-vc-hairline pt-4 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-[15px] font-medium text-vc-ink">
                    {firstFlag.label}
                  </h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      FLAG_PILL[firstFlag.severity].className
                    }`}
                  >
                    {FLAG_PILL[firstFlag.severity].label}
                  </span>
                </div>
                <p className="text-[14px] font-normal leading-[1.6] text-vc-gray-dark">
                  {firstFlag.detail}
                </p>
              </div>
            )}

            {remainingFlags.length > 0 && (
              <LockedFeature
                locked={!canFullAudit}
                title={`${remainingFlags.length} temuan detektor lainnya`}
                description="Buka seluruh temuan pola ulasan, sentimen sosial, dan riwayat toko."
                className="rounded-[18px]"
              >
                <ul className="divide-y divide-vc-hairline border-y border-vc-hairline">
                  {remainingFlags.map((flag) => {
                    const pill = FLAG_PILL[flag.severity];
                    return (
                      <li key={flag.code} className="py-4 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-[15px] font-medium text-vc-ink">
                            {flag.label}
                          </h3>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${pill.className}`}
                          >
                            {pill.label}
                          </span>
                        </div>
                        <p className="text-[14px] font-normal leading-[1.6] text-vc-gray-dark">
                          {flag.detail}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              </LockedFeature>
            )}
          </section>

          <section
            aria-labelledby="histogram-heading"
            className="vc-panel-dense min-w-0 p-6 md:p-8 lg:col-span-5 space-y-5"
          >
            <div className="space-y-1">
              <h2
                id="histogram-heading"
                className="text-[22px] font-bold text-vc-ink"
              >
                Distribusi rating
              </h2>
              <p className="text-[14px] font-normal text-vc-gray-dark">
                Sebaran {trust.consistency.totalReviews} ulasan yang dianalisis.
              </p>
            </div>

            <div className="space-y-3.5">
              {starLevels.map((star) => {
                const count = trust.consistency.ratingDistribution[star];
                const ratio =
                  trust.consistency.totalReviews > 0
                    ? count / trust.consistency.totalReviews
                    : 0;
                const pct = Math.round(ratio * 100);
                return (
                  <div
                    key={star}
                    className="flex items-center gap-3 text-[13px]"
                  >
                    <span className="font-num w-16 font-normal text-vc-gray-dark shrink-0">
                      Bintang {star}
                    </span>
                    <div
                      role="img"
                      aria-label={`Bintang ${star}: ${count} ulasan (${pct}%)`}
                      className="h-2.5 flex-1 overflow-hidden rounded-full border border-vc-control-border bg-vc-white/75"
                    >
                      <div
                        className="h-full rounded-full bg-vc-ink"
                        style={{
                          width: `${pct}%`,
                          minWidth: count > 0 ? "6px" : undefined,
                        }}
                      />
                    </div>
                    <span className="font-num w-20 text-right text-[13px] font-normal text-vc-gray-dark shrink-0">
                      {count} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>

            <dl className="grid grid-cols-2 divide-y divide-vc-hairline border-t border-vc-hairline pt-2 text-[13px]">
              <div className="py-3.5 pr-4">
                <dt className="font-normal text-vc-gray-dark">
                  Ulasan hampir identik
                </dt>
                <dd className="font-num mt-1 text-[17px] font-bold text-vc-ink">
                  {trust.consistency.nearDuplicateCount} (
                  {Math.round(trust.consistency.nearDuplicateShare * 100)}%)
                </dd>
              </div>
              <div className="py-3.5 pl-4 border-l border-vc-hairline">
                <dt className="font-normal text-vc-gray-dark">
                  Puncak bintang 5 (2 jam)
                </dt>
                <dd className="font-num mt-1 text-[17px] font-bold text-vc-ink">
                  {trust.consistency.maxBurstCount} ulasan
                </dd>
              </div>
              <div className="py-3.5 pr-4">
                <dt className="font-normal text-vc-gray-dark">
                  Bintang 5 singkat (≤4 kata)
                </dt>
                <dd className="font-num mt-1 text-[17px] font-bold text-vc-ink">
                  {trust.consistency.shortFiveStarCount} (
                  {Math.round(trust.consistency.shortFiveStarShare * 100)}%)
                </dd>
              </div>
              <div className="py-3.5 pl-4 border-l border-vc-hairline">
                <dt className="font-normal text-vc-gray-dark">
                  Pesanan selesai
                </dt>
                <dd className="font-num mt-1 text-[17px] font-bold text-vc-ink">
                  {formatNumberId(store.completedOrders)}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      )}

      {/* Social Sentiment Split (shown for full audit stores) */}
      {historyAvailable && (
        <section
          aria-labelledby="social-heading"
          className="vc-panel-dense p-6 md:p-8 space-y-6"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <h2
                id="social-heading"
                className="text-[22px] font-bold text-vc-ink"
              >
                Sentimen media sosial (X, TikTok, Instagram)
              </h2>
              <p className="text-[14px] font-normal text-vc-gray-dark">
                Total sampel{" "}
                <span className="font-num font-medium text-vc-ink">
                  {trust.sentiment.sampleSize} unggahan
                </span>{" "}
                · skor mentah{" "}
                <span className="font-num font-medium text-vc-ink">
                  {trust.sentiment.rawScore}
                </span>{" "}
                menjadi{" "}
                <span className="font-num font-medium text-vc-ink">
                  {trust.sentiment.score}
                </span>{" "}
                (faktor keyakinan{" "}
                {formatPercent(trust.sentiment.confidenceFactor)}).
              </p>
            </div>
            <div className="font-num flex flex-wrap items-center gap-4 text-[13px] font-normal text-vc-gray-dark">
              <span>Positif: {trust.sentiment.positiveCount}</span>
              <span>Netral: {trust.sentiment.neutralCount}</span>
              <span>Negatif: {trust.sentiment.negativeCount}</span>
            </div>
          </div>

          <div className="grid divide-y divide-vc-hairline border-y border-vc-hairline md:grid-cols-3 md:divide-x md:divide-y-0">
            {trust.sentiment.byPlatform.map((plat, idx) => {
              const posPct =
                plat.total > 0
                  ? Math.round((plat.positive / plat.total) * 100)
                  : 0;
              const neuPct =
                plat.total > 0
                  ? Math.round((plat.neutral / plat.total) * 100)
                  : 0;
              const negPct =
                plat.total > 0 ? Math.max(0, 100 - posPct - neuPct) : 0;

              return (
                <div
                  key={plat.platform}
                  className={`py-5 space-y-3 ${
                    idx === 0
                      ? "md:pr-6"
                      : idx === 1
                        ? "md:px-6"
                        : "md:pl-6"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[15px] font-bold text-vc-ink">
                      {plat.platform}
                    </h3>
                    <span className="font-num text-[13px] font-normal text-vc-gray-dark">
                      n = {plat.total}
                    </span>
                  </div>

                  <div
                    role="img"
                    aria-label={`${plat.platform}: ${posPct}% positif, ${neuPct}% netral, ${negPct}% negatif dari ${plat.total} unggahan`}
                    className="flex h-3 w-full overflow-hidden rounded-full border border-vc-control-border bg-vc-white"
                  >
                    {posPct > 0 && (
                      <div
                        className="bg-vc-blue"
                        style={{ width: `${posPct}%` }}
                      />
                    )}
                    {neuPct > 0 && (
                      <div
                        className="bg-vc-blue-soft"
                        style={{ width: `${neuPct}%` }}
                      />
                    )}
                    {negPct > 0 && (
                      <div
                        className="bg-vc-ink"
                        style={{ width: `${negPct}%` }}
                      />
                    )}
                  </div>

                  <div className="font-num flex justify-between text-[13px] font-normal text-vc-gray-dark">
                    <span>Positif {posPct}%</span>
                    <span>Netral {neuPct}%</span>
                    <span>Negatif {negPct}%</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-3">
            <h3 className="text-[15px] font-medium text-vc-ink">
              Sampel pembahasan publik terbaru
            </h3>
            <ul className="divide-y divide-vc-hairline border-y border-vc-hairline">
              {socialPosts.slice(0, 6).map((post) => (
                <li key={post.id} className="py-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                    <span className="font-medium text-vc-ink">
                      {post.platform} ·{" "}
                      <span className="font-normal text-vc-gray-dark">
                        {post.handle}
                      </span>
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium border-[1.5px] border-[rgba(19,20,21,0.85)] ${
                        post.polarity === "positive"
                          ? "bg-vc-blue text-vc-white"
                          : post.polarity === "negative"
                            ? "bg-vc-ink text-vc-white"
                            : "bg-vc-white text-vc-ink"
                      }`}
                    >
                      {post.polarity === "positive"
                        ? "Positif"
                        : post.polarity === "negative"
                          ? "Negatif"
                          : "Netral"}
                    </span>
                  </div>
                  <p className="text-[14px] font-normal leading-[1.6] text-vc-gray-dark">
                    {post.excerpt}
                  </p>
                  <p className="font-num text-[12px] font-normal text-vc-gray">
                    {formatFullDateId(post.postedAt)} · {post.engagement}{" "}
                    interaksi
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Sample Buyer Reviews: Locked for Gratis, full for Plus */}
      <section
        aria-labelledby="reviews-heading"
        className="vc-panel-dense p-6 md:p-8 space-y-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2
              id="reviews-heading"
              className="text-[22px] font-bold text-vc-ink"
            >
              Sampel ulasan pembeli
            </h2>
            <p className="text-[14px] font-normal text-vc-gray-dark">
              {canFullAudit
                ? selectedTheme
                  ? `Menampilkan ${displayedReviews.length} ulasan terkait tema "${
                      trust.complaintThemes.find((t) => t.id === selectedTheme)
                        ?.label ?? selectedTheme
                    }".`
                  : suspiciousReviews.length > 0 && historyAvailable
                    ? `${suspiciousReviews.length} dari ${trust.consistency.totalReviews} ulasan ditandai oleh detektor duplikasi, lonjakan waktu, atau teks singkat.`
                    : `${trust.consistency.totalReviews} ulasan dari ${store.sourceLabel}.`
                : `Baca sampel ulasan bertanda kecurigaan dan filter per tema keluhan dengan Plus.`}
            </p>
          </div>

          {canFullAudit && historyAvailable && (
            <div
              role="tablist"
              aria-label="Filter tampilan ulasan"
              onKeyDown={(e) => {
                if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                  e.preventDefault();
                  setReviewTab((prev) =>
                    prev === "flagged" ? "all" : "flagged"
                  );
                  setVisibleReviewLimit(8);
                }
              }}
              className="vc-control-outline inline-flex self-start rounded-full bg-vc-white/75 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={reviewTab === "flagged"}
                tabIndex={reviewTab === "flagged" ? 0 : -1}
                onClick={() => {
                  setReviewTab("flagged");
                  setSelectedTheme(null);
                  setVisibleReviewLimit(8);
                }}
                className={`min-h-[38px] rounded-full px-4 text-[13px] font-medium transition-colors cursor-pointer ${
                  reviewTab === "flagged"
                    ? "bg-vc-blue text-vc-white border border-vc-blue-dark"
                    : "border border-transparent text-vc-ink hover:bg-vc-white"
                }`}
              >
                Mencurigakan ({suspiciousReviews.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={reviewTab === "all"}
                tabIndex={reviewTab === "all" ? 0 : -1}
                onClick={() => {
                  setReviewTab("all");
                  setVisibleReviewLimit(8);
                }}
                className={`min-h-[38px] rounded-full px-4 text-[13px] font-medium transition-colors cursor-pointer ${
                  reviewTab === "all"
                    ? "bg-vc-blue text-vc-white border border-vc-blue-dark"
                    : "border border-transparent text-vc-ink hover:bg-vc-white"
                }`}
              >
                Semua ({trust.consistency.totalReviews})
              </button>
            </div>
          )}
        </div>

        <LockedFeature
          locked={!canFullAudit}
          title="Sampel ulasan pembeli tersedia di Plus"
          description="Periksa kutipan ulasan yang ditandai duplikat, lonjakan 2 jam, dan keluhan pembeli."
          className="rounded-[18px]"
        >
          {displayedReviews.length === 0 ? (
            <div className="border-t border-vc-hairline pt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[14px] font-normal text-vc-ink">
                Tidak ada ulasan yang cocok dengan filter ini.
              </p>
              {selectedTheme && (
                <button
                  type="button"
                  onClick={() => setSelectedTheme(null)}
                  className="vc-btn-secondary min-h-[38px] px-4 text-[13px]"
                >
                  Reset tema keluhan
                </button>
              )}
            </div>
          ) : (
            <>
              <ul className="divide-y divide-vc-hairline border-y border-vc-hairline">
                {displayedReviews
                  .slice(0, canFullAudit ? visibleReviewLimit : 4)
                  .map((rev) => (
                    <li
                      key={rev.id}
                      className={`py-4 space-y-2 ${
                        rev.isSuspicious ? "pl-4 border-l-2 border-vc-ink" : ""
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                        <div className="flex flex-wrap items-center gap-2 text-vc-gray-dark">
                          <span className="font-medium text-vc-ink">
                            {rev.authorMask}
                          </span>
                          <span>·</span>
                          <span className="font-num">Bintang {rev.rating}</span>
                          <span>·</span>
                          <span>{rev.productSnippet}</span>
                        </div>
                        <span className="text-[12px] font-normal text-vc-gray">
                          {formatDateTimeId(rev.createdAt)}
                        </span>
                      </div>

                      <p className="text-[15px] font-normal leading-[1.6] text-vc-ink">
                        {rev.text}
                      </p>

                      {rev.flags.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-0.5">
                          {rev.flags.map((f) => (
                            <span
                              key={f}
                              className="rounded-full border-[1.5px] border-dashed border-[rgba(19,20,21,0.85)] bg-vc-white px-2.5 py-0.5 text-[12px] font-medium text-vc-ink"
                            >
                              {f}
                            </span>
                          ))}
                        </div>
                      )}
                    </li>
                  ))}
              </ul>

              {canFullAudit && displayedReviews.length > visibleReviewLimit && (
                <div className="pt-4">
                  <button
                    type="button"
                    onClick={() => setVisibleReviewLimit((n) => n + 10)}
                    className="vc-btn-secondary px-5 text-[14px]"
                  >
                    Tampilkan lebih banyak ulasan (
                    {displayedReviews.length - visibleReviewLimit} tersisa)
                  </button>
                </div>
              )}
            </>
          )}
        </LockedFeature>
      </section>

      {/* Products sold by this store */}
      {offers.length > 0 && (
        <section
          aria-labelledby="store-offers-heading"
          className="vc-panel-dense p-6 md:p-8 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="store-offers-heading"
              className="text-[22px] font-bold text-vc-ink"
            >
              Produk yang dijual {store.name}
            </h2>
            <TrustScoreBadge
              score={trust.score}
              band={trust.band}
              bandLabel={
                trust.isIncomplete
                  ? `${trust.bandLabel} · belum lengkap`
                  : trust.bandLabel
              }
            />
          </div>

          <ul className="divide-y divide-vc-hairline border-t border-vc-hairline">
            {offers.map((item) => (
              <li
                key={item.offer.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <Link
                    href={`/produk/${item.product.slug}`}
                    className="text-[16px] font-bold text-vc-ink hover:text-vc-blue"
                  >
                    {item.product.name}
                  </Link>
                  <p className="text-[13px] font-normal text-vc-gray-dark">
                    {item.product.categoryLabel} · {item.product.variant}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="sm:text-right">
                    <span className="font-num block text-[20px] font-bold text-vc-ink">
                      {formatRupiah(item.totalPriceReguler)}
                    </span>
                    <span className="font-num block text-[12px] font-normal text-vc-gray-dark">
                      etalase {formatRupiah(item.listedPrice)}
                    </span>
                  </div>
                  <Link
                    href={`/produk/${item.product.slug}`}
                    className="vc-btn-secondary px-5 text-[14px]"
                  >
                    Bandingkan
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
