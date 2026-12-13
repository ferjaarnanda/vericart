"use client";

import { useId } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { formatFullDateId } from "@/lib/engine";
import { PLAN_COMPARISON_ROWS, PLANS } from "@/lib/plans";
import { usePlan } from "@/lib/store/usePlanStore";

export function PaketClient() {
  const tableCaptionId = useId();
  const { isPlus, trialEndsAt, hydrated, startPlusTrial, revertToFree } =
    usePlan();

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
          Gunakan fitur inti perbandingan biaya akhir Shopee dan Tokopedia secara
          gratis, atau aktifkan Plus untuk akses tanpa batas, toko global, audit
          toko lengkap, dan riwayat harga 30 hari.
        </p>
      </header>

      {/* ONE Comparison Table + Activation Controls inside ONE Frosted Panel */}
      <section className="vc-panel-dense p-6 md:p-10 space-y-8">
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={tableCaptionId}
          className="vc-table-wrapper"
        >
          <table className="w-full border-collapse text-left text-[12px] sm:text-[14px]">
            <caption
              id={tableCaptionId}
              className="visually-hidden"
            >
              Perbandingan fitur paket Gratis dan paket Plus VeriCart
            </caption>
            <thead className="border-b border-vc-hairline">
              <tr>
                <th
                  scope="col"
                  className="w-[46%] sm:w-[52%] pb-3.5 pr-2 sm:pr-4 text-[12px] sm:text-[13px] font-medium text-vc-gray-dark"
                >
                  Fitur
                </th>
                <th
                  scope="col"
                  className="w-[27%] sm:w-[24%] pb-3.5 px-1.5 sm:px-4 text-center align-bottom"
                >
                  <span className="block text-[14px] sm:text-[16px] font-bold text-vc-ink">
                    {PLANS.free.label}
                  </span>
                  <span className="font-num block text-[11px] sm:text-[13px] font-normal text-vc-gray-dark">
                    {PLANS.free.priceLabel}
                  </span>
                </th>
                <th
                  scope="col"
                  className="w-[27%] sm:w-[24%] pb-3.5 pl-1.5 sm:pl-4 text-center align-bottom"
                >
                  <span className="block text-[14px] sm:text-[16px] font-bold text-vc-blue">
                    {PLANS.plus.label}
                  </span>
                  <span className="font-num block text-[11px] sm:text-[13px] font-normal text-vc-gray-dark">
                    {PLANS.plus.priceLabel}
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-vc-hairline">
              {PLAN_COMPARISON_ROWS.map((row) => (
                <tr key={row.feature}>
                  <th
                    scope="row"
                    className="py-3.5 pr-2 sm:py-4 sm:pr-4 font-medium leading-snug text-vc-ink"
                  >
                    {row.feature}
                  </th>
                  <td className="font-num py-3.5 px-1.5 sm:py-4 sm:px-4 text-center font-normal leading-snug text-vc-gray-dark">
                    {row.free === "✓" ? (
                      <span className="inline-flex items-center justify-center text-vc-ink">
                        <Check
                          size={16}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <span className="visually-hidden">Termasuk</span>
                      </span>
                    ) : (
                      row.free
                    )}
                  </td>
                  <td className="font-num py-3.5 pl-1.5 sm:py-4 sm:pl-4 text-center font-medium leading-snug text-vc-ink">
                    {row.plus === "✓" ? (
                      <span className="inline-flex items-center justify-center text-vc-blue">
                        <Check
                          size={16}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <span className="visually-hidden">Termasuk</span>
                      </span>
                    ) : (
                      row.plus
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Plan Activation / Status Strip */}
        <div
          aria-live="polite"
          className="border-t border-vc-hairline pt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        >
          {!hydrated ? (
            <div className="vc-skeleton h-10 w-64" />
          ) : isPlus ? (
            <>
              <div className="space-y-1">
                <p className="text-[16px] font-bold text-vc-ink">
                  Plus aktif{formattedEndDate ? ` sampai ${formattedEndDate}` : ""}
                </p>
                <p className="text-[14px] font-normal text-vc-gray-dark">
                  Seluruh fitur Plus sudah terbuka: cek harga tanpa batas, toko
                  global, audit reputasi lengkap, riwayat 30 hari, dan hingga 20
                  pantauan.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link href="/cari" className="vc-btn-primary px-5 text-[14px]">
                  Lanjut belanja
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
