"use client";

import { useId } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { formatFullDateId } from "@/lib/engine";
import { ACCESS_LEVELS, PLAN_COMPARISON_ROWS } from "@/lib/plans";
import { usePlan } from "@/lib/store/usePlanStore";

function renderCellValue(value: string, highlightBlue = false) {
  if (value === "✓") {
    return (
      <span
        className={`inline-flex items-center justify-center ${
          highlightBlue ? "text-vc-blue" : "text-vc-ink"
        }`}
      >
        <Check size={16} strokeWidth={1.75} aria-hidden="true" />
        <span className="visually-hidden">Termasuk</span>
      </span>
    );
  }
  return value;
}

export function PaketClient() {
  const tableCaptionId = useId();
  const {
    accessLevel,
    isGuest,
    isPlus,
    trialEndsAt,
    hydrated,
    startPlusTrial,
    revertToFree,
  } = usePlan();

  const formattedEndDate = trialEndsAt
    ? formatFullDateId(trialEndsAt.slice(0, 10))
    : null;

  return (
    <div className="vc-container pt-[112px] pb-16 md:pt-[124px] md:pb-24 space-y-10">
      {/* Page Title directly over fixed wallpaper */}
      <header className="space-y-3 max-w-2xl">
        <h1 className="text-[32px] sm:text-[42px] font-bold leading-[1.12] tracking-[-0.02em] text-white">
          Paket VeriCart
        </h1>
        <p className="max-w-[56ch] text-[15px] font-normal leading-[1.6] text-white/85">
          Mulai langsung sebagai Tamu tanpa akun, daftar Gratis untuk menyimpan
          favorit dan pantauan harga, atau aktifkan Plus untuk cek tanpa batas,
          toko global, audit lengkap, dan riwayat 30 hari.
        </p>
      </header>

      {/* ONE 3-Column Comparison Table (Tamu | Gratis | Plus) inside ONE Frosted Panel */}
      <section className="vc-panel-dense p-6 md:p-10 space-y-8">
        {/* Desktop & Tablet (>= 640px): clean 4-column table (Fitur | Tamu | Gratis | Plus) */}
        <div
          role="region"
          aria-labelledby={tableCaptionId}
          className="hidden sm:block"
        >
          <table className="w-full table-fixed border-collapse text-left text-[13px] md:text-[14px]">
            <caption id={tableCaptionId} className="visually-hidden">
              Perbandingan fitur tingkat akses Tamu, Gratis, dan Plus di VeriCart
            </caption>
            <thead className="border-b border-vc-hairline">
              <tr>
                <th
                  scope="col"
                  className="w-[40%] pb-4 pr-4 text-[13px] font-medium text-vc-gray-dark"
                >
                  Fitur
                </th>
                <th
                  scope="col"
                  className="w-[20%] pb-4 px-2 text-center align-bottom"
                >
                  <span className="block text-[15px] md:text-[16px] font-bold text-vc-ink">
                    {ACCESS_LEVELS.guest.label}
                  </span>
                  <span className="block text-[12px] font-normal text-vc-gray-dark">
                    {ACCESS_LEVELS.guest.priceLabel}
                  </span>
                </th>
                <th
                  scope="col"
                  className="w-[20%] pb-4 px-2 text-center align-bottom"
                >
                  <span className="block text-[15px] md:text-[16px] font-bold text-vc-ink">
                    {ACCESS_LEVELS.free.label}
                  </span>
                  <span className="font-num block text-[12px] font-normal text-vc-gray-dark">
                    {ACCESS_LEVELS.free.priceLabel}
                  </span>
                </th>
                <th
                  scope="col"
                  className="w-[20%] pb-4 pl-2 text-center align-bottom"
                >
                  <span className="block text-[15px] md:text-[16px] font-bold text-vc-blue">
                    {ACCESS_LEVELS.plus.label}
                  </span>
                  <span className="font-num block text-[12px] font-normal text-vc-gray-dark">
                    {ACCESS_LEVELS.plus.priceLabel}
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-vc-hairline">
              {PLAN_COMPARISON_ROWS.map((row) => (
                <tr key={row.feature}>
                  <th
                    scope="row"
                    className="py-4 pr-4 font-medium leading-snug text-vc-ink"
                  >
                    {row.feature}
                  </th>
                  <td className="font-num py-4 px-2 text-center font-normal leading-snug text-vc-gray-dark">
                    {renderCellValue(row.guest, false)}
                  </td>
                  <td className="font-num py-4 px-2 text-center font-normal leading-snug text-vc-ink">
                    {renderCellValue(row.free, false)}
                  </td>
                  <td className="font-num py-4 pl-2 text-center font-medium leading-snug text-vc-ink">
                    {renderCellValue(row.plus, true)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile (< 640px): clean stacked rows with 3-column mini-grid (0 overflow at 390px) */}
        <div className="sm:hidden space-y-4">
          <div className="grid grid-cols-3 gap-2 border-b border-vc-hairline pb-3 text-center">
            <div>
              <p className="text-[13px] font-bold text-vc-ink">
                {ACCESS_LEVELS.guest.label}
              </p>
              <p className="text-[11px] font-normal text-vc-gray-dark">
                {ACCESS_LEVELS.guest.priceLabel}
              </p>
            </div>
            <div>
              <p className="text-[13px] font-bold text-vc-ink">
                {ACCESS_LEVELS.free.label}
              </p>
              <p className="font-num text-[11px] font-normal text-vc-gray-dark">
                {ACCESS_LEVELS.free.priceLabel}
              </p>
            </div>
            <div>
              <p className="text-[13px] font-bold text-vc-blue">
                {ACCESS_LEVELS.plus.label}
              </p>
              <p className="font-num text-[11px] font-normal text-vc-gray-dark">
                Rp25rb/bln
              </p>
            </div>
          </div>

          <ul className="divide-y divide-vc-hairline">
            {PLAN_COMPARISON_ROWS.map((row) => (
              <li key={row.feature} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                <p className="text-[13px] font-medium text-vc-ink">
                  {row.feature}
                </p>
                <div className="grid grid-cols-3 gap-2 text-center text-[12px]">
                  <div className="font-num text-vc-gray-dark">
                    {renderCellValue(row.guest, false)}
                  </div>
                  <div className="font-num text-vc-ink">
                    {renderCellValue(row.free, false)}
                  </div>
                  <div className="font-num font-medium text-vc-ink">
                    {renderCellValue(row.plus, true)}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Plan Activation / Status Strip */}
        <div
          aria-live="polite"
          className="border-t border-vc-hairline pt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        >
          {!hydrated ? (
            <div className="vc-skeleton h-10 w-64" />
          ) : isGuest ? (
            <>
              <div className="space-y-1">
                <p className="text-[16px] font-bold text-vc-ink">
                  Akses saat ini: {ACCESS_LEVELS[accessLevel].label}
                </p>
                <p className="text-[14px] font-normal text-vc-gray-dark">
                  Buat akun gratis untuk menikmati 10 cek/hari, favorit,
                  pantauan harga, dan mengaktifkan masa coba Plus 7 hari.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Link
                  href="/daftar?next=/paket"
                  className="vc-btn-primary px-6 text-[14px]"
                >
                  Coba Plus 7 hari
                </Link>
                <Link
                  href="/masuk?next=/paket"
                  className="vc-btn-secondary px-5 text-[14px]"
                >
                  Masuk
                </Link>
              </div>
            </>
          ) : isPlus ? (
            <>
              <div className="space-y-1">
                <p className="text-[16px] font-bold text-vc-ink">
                  Plus aktif
                  {formattedEndDate ? ` sampai ${formattedEndDate}` : ""}
                </p>
                <p className="text-[14px] font-normal text-vc-gray-dark">
                  Seluruh fitur Plus sudah terbuka: cek harga tanpa batas, toko
                  global, audit reputasi lengkap, riwayat 30 hari, dan hingga 20
                  pantauan.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href="/dashboard"
                  className="vc-btn-primary px-5 text-[14px]"
                >
                  Buka Dashboard
                </Link>
                <button
                  type="button"
                  onClick={() => revertToFree()}
                  className="vc-btn-secondary px-5 text-[14px]"
                >
                  Kembali ke Gratis
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1">
                <p className="text-[16px] font-bold text-vc-ink">
                  Paket aktif saat ini: Gratis (Rp0)
                </p>
                <p className="text-[14px] font-normal text-vc-gray-dark">
                  Aktifkan masa coba Plus 7 hari langsung di browser tanpa
                  pembayaran. Otomatis kembali ke Gratis setelah 7 hari.
                </p>
              </div>
              <button
                type="button"
                onClick={() => startPlusTrial()}
                className="vc-btn-primary px-6 text-[14px] shrink-0"
              >
                Coba Plus 7 hari
              </button>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
