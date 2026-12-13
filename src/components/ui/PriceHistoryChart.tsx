"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp, Lock } from "lucide-react";
import {
  formatFullDateId,
  formatRupiah,
  formatShortDateId,
  type PriceHistoryPoint,
} from "@/lib/engine";

interface PriceHistoryChartProps {
  points: PriceHistoryPoint[];
  storeName: string;
  maxDays?: number;
}

export function PriceHistoryChart({
  points,
  storeName,
  maxDays = 30,
}: PriceHistoryChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);
  const tableCaptionId = useId();

  const isPartialLock = maxDays < points.length;
  const splitIndex = isPartialLock
    ? Math.max(0, points.length - maxDays)
    : 0;

  const visiblePoints = useMemo(
    () => (isPartialLock ? points.slice(splitIndex) : points),
    [points, isPartialLock, splitIndex]
  );

  // Domain stats across full curve so the locked 23-day background lines up smoothly with the visible 7-day curve
  const fullStats = useMemo(() => {
    if (points.length === 0) {
      return { min: 0, max: 0, avg: 0 };
    }
    let min = points[0].totalPrice;
    let max = points[0].totalPrice;
    let sum = 0;
    for (const p of points) {
      sum += p.totalPrice;
      if (p.totalPrice < min) min = p.totalPrice;
      if (p.totalPrice > max) max = p.totalPrice;
    }
    return { min, max, avg: Math.round(sum / points.length) };
  }, [points]);

  // Displayed summary stats reflect the unlocked range (7 days on Gratis, 30 days on Plus)
  const visibleStats = useMemo(() => {
    if (visiblePoints.length === 0) {
      return { min: 0, max: 0, avg: 0, minGlobalIdx: 0, maxGlobalIdx: 0 };
    }
    let min = visiblePoints[0].totalPrice;
    let max = visiblePoints[0].totalPrice;
    let minGlobalIdx = splitIndex;
    let maxGlobalIdx = splitIndex;
    let sum = 0;
    visiblePoints.forEach((p, idx) => {
      sum += p.totalPrice;
      if (p.totalPrice < min) {
        min = p.totalPrice;
        minGlobalIdx = splitIndex + idx;
      }
      if (p.totalPrice > max) {
        max = p.totalPrice;
        maxGlobalIdx = splitIndex + idx;
      }
    });
    return {
      min,
      max,
      avg: Math.round(sum / visiblePoints.length),
      minGlobalIdx,
      maxGlobalIdx,
    };
  }, [visiblePoints, splitIndex]);

  if (points.length === 0) {
    return (
      <p className="text-[14px] font-normal text-vc-gray-dark">
        Riwayat harga belum tersedia.
      </p>
    );
  }

  const width = 680;
  const height = 228;
  const padLeft = 14;
  const padRight = 14;
  const padTop = 24;
  const padBottom = 34;

  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const valueSpread = Math.max(10000, fullStats.max - fullStats.min);
  const domainMin = fullStats.min - valueSpread * 0.16;
  const domainMax = fullStats.max + valueSpread * 0.16;
  const domainRange = domainMax - domainMin;

  const getX = (idx: number) =>
    padLeft + (idx / Math.max(1, points.length - 1)) * plotWidth;
  const getY = (val: number) =>
    padTop + ((domainMax - val) / domainRange) * plotHeight;

  const coords = points.map((p, idx) => ({
    x: getX(idx),
    y: getY(p.totalPrice),
    point: p,
    idx,
  }));

  const lockedCoords = isPartialLock ? coords.slice(0, splitIndex + 1) : [];
  const visibleCoords = isPartialLock ? coords.slice(splitIndex) : coords;

  const lockedPathD = lockedCoords
    .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");

  const visiblePathD = visibleCoords
    .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");

  const avgY = getY(visibleStats.avg);
  const minY = getY(visibleStats.min);
  const maxY = getY(visibleStats.max);

  const splitX = isPartialLock ? coords[splitIndex].x : padLeft;
  const lockedOverlayWidthPct = isPartialLock
    ? Math.max(58, Math.min(76, (splitX / width) * 100))
    : 0;

  const tickIndices = isPartialLock
    ? Array.from(new Set([splitIndex, points.length - 1]))
    : Array.from(
        new Set([
          0,
          Math.floor(points.length * 0.33),
          Math.floor(points.length * 0.66),
          points.length - 1,
        ])
      );

  const selected =
    activeIndex !== null &&
    activeIndex >= splitIndex &&
    coords[activeIndex]
      ? coords[activeIndex]
      : null;

  const rangeLabel = isPartialLock ? `${maxDays} hr` : "30 hr";
  const rangeDaysFull = isPartialLock ? `${maxDays} hari` : "30 hari";

  return (
    <figure className="space-y-4">
      <div className="grid grid-cols-3 gap-3 border-y border-vc-hairline py-3.5">
        <div>
          <p className="text-[12px] font-normal text-vc-gray-dark">
            Terendah {rangeLabel}
          </p>
          <p className="font-num mt-0.5 text-[16px] font-bold text-vc-ink">
            {formatRupiah(visibleStats.min)}
          </p>
        </div>
        <div>
          <p className="text-[12px] font-normal text-vc-gray-dark">
            Rata-rata {rangeLabel}
          </p>
          <p className="font-num mt-0.5 text-[16px] font-bold text-vc-ink">
            {formatRupiah(visibleStats.avg)}
          </p>
        </div>
        <div>
          <p className="text-[12px] font-normal text-vc-gray-dark">
            Tertinggi {rangeLabel}
          </p>
          <p className="font-num mt-0.5 text-[16px] font-bold text-vc-gray-dark">
            {formatRupiah(visibleStats.max)}
          </p>
        </div>
      </div>

      <div className="relative py-2">
        <div
          aria-live="polite"
          className="mb-3 flex min-h-7 flex-wrap items-center justify-between gap-2 text-[13px]"
        >
          {selected ? (
            <>
              <span className="font-medium text-vc-ink">
                {formatFullDateId(selected.point.date)}
              </span>
              <span className="flex flex-wrap items-center gap-3 text-vc-gray-dark">
                <span>
                  Total:{" "}
                  <strong className="font-num font-bold text-vc-ink">
                    {formatRupiah(selected.point.totalPrice)}
                  </strong>
                </span>
                <span>
                  Etalase:{" "}
                  <span className="font-num">
                    {formatRupiah(selected.point.listedPrice)}
                  </span>
                </span>
              </span>
            </>
          ) : (
            <span className="font-normal text-vc-gray-dark">
              Arahkan kursor atau gunakan Tab ke titik grafik {rangeDaysFull}{" "}
              terakhir ({storeName}).
            </span>
          )}
        </div>

        <div className="relative min-h-[195px]">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={`Grafik riwayat harga total ${rangeDaysFull} di ${storeName}. Terendah ${formatRupiah(
              visibleStats.min
            )}, rata-rata ${formatRupiah(
              visibleStats.avg
            )}, tertinggi ${formatRupiah(visibleStats.max)}.`}
            className="w-full h-auto overflow-visible"
            onMouseLeave={() => setActiveIndex(null)}
          >
            <line
              x1={padLeft}
              y1={maxY}
              x2={width - padRight}
              y2={maxY}
              stroke="#DBE1E8"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
            <line
              x1={padLeft}
              y1={avgY}
              x2={width - padRight}
              y2={avgY}
              stroke="#767A8C"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
            <line
              x1={padLeft}
              y1={minY}
              x2={width - padRight}
              y2={minY}
              stroke="#4B5666"
              strokeOpacity="0.45"
              strokeDasharray="3 3"
              strokeWidth="1"
            />

            {/* Older 23 days drawn dimmed when on Gratis */}
            {isPartialLock && lockedPathD && (
              <>
                <path
                  d={lockedPathD}
                  fill="none"
                  stroke="#767A8C"
                  strokeOpacity="0.42"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <line
                  x1={splitX}
                  y1={padTop}
                  x2={splitX}
                  y2={padTop + plotHeight}
                  stroke="#131415"
                  strokeOpacity="0.25"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
              </>
            )}

            {/* Labels only in unlocked area so nothing clashes with lock overlay */}
            {!isPartialLock && (
              <>
                <text
                  x={padLeft + 4}
                  y={Math.max(12, maxY - 5)}
                  fill="#4B5666"
                  fontSize="11"
                  fontWeight="500"
                >
                  Maks
                </text>
                <text
                  x={padLeft + 4}
                  y={avgY - 5}
                  fill="#4B5666"
                  fontSize="11"
                  fontWeight="500"
                >
                  Rata-rata
                </text>
                <text
                  x={padLeft + 4}
                  y={Math.min(padTop + plotHeight - 4, minY + 13)}
                  fill="#131415"
                  fontSize="11"
                  fontWeight="500"
                >
                  Min
                </text>
              </>
            )}

            {/* Active visible line */}
            <path
              d={visiblePathD}
              fill="none"
              stroke="#1153ED"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="vc-chart-line"
            />

            <circle
              cx={coords[visibleStats.minGlobalIdx].x}
              cy={coords[visibleStats.minGlobalIdx].y}
              r="4.5"
              fill="#1153ED"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
            <circle
              cx={coords[visibleStats.maxGlobalIdx].x}
              cy={coords[visibleStats.maxGlobalIdx].y}
              r="4"
              fill="#4B5666"
              stroke="#FFFFFF"
              strokeWidth="2"
            />

            {selected && (
              <>
                <line
                  x1={selected.x}
                  y1={padTop}
                  x2={selected.x}
                  y2={padTop + plotHeight}
                  stroke="#1153ED"
                  strokeOpacity="0.3"
                  strokeWidth="1.5"
                />
                <circle
                  cx={selected.x}
                  cy={selected.y}
                  r="6"
                  fill="#1153ED"
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                />
              </>
            )}

            {/* Interactive focus/hover targets ONLY for unlocked days */}
            {visibleCoords.map((c, localIdx) => (
              <circle
                key={c.point.date}
                cx={c.x}
                cy={c.y}
                r="11"
                fill="transparent"
                tabIndex={
                  isPartialLock ||
                  localIdx % 5 === 0 ||
                  localIdx === visibleCoords.length - 1
                    ? 0
                    : -1
                }
                role="button"
                aria-label={`${formatFullDateId(
                  c.point.date
                )}: total ${formatRupiah(c.point.totalPrice)}`}
                onMouseEnter={() => setActiveIndex(c.idx)}
                onFocus={() => setActiveIndex(c.idx)}
                onClick={() => setActiveIndex(c.idx)}
                className="cursor-pointer outline-none"
              />
            ))}

            {tickIndices.map((idx) => {
              const c = coords[idx];
              const anchor =
                idx === 0
                  ? "start"
                  : idx === points.length - 1
                    ? "end"
                    : "middle";
              return (
                <text
                  key={c.point.date}
                  x={c.x}
                  y={height - 8}
                  textAnchor={anchor}
                  fill="#4B5666"
                  fontSize="11"
                  fontWeight="500"
                >
                  {formatShortDateId(c.point.date)}
                </text>
              );
            })}
          </svg>

          {/* Locked older 23 days overlay for Gratis — sits above x-axis date ticks */}
          {isPartialLock && (
            <div
              className="absolute top-0 bottom-7 left-0 flex flex-col items-center justify-center gap-2 rounded-[16px] p-3 text-center"
              style={{
                width: `calc(${lockedOverlayWidthPct}% - 10px)`,
                background: "rgba(255, 255, 255, 0.56)",
                backdropFilter: "blur(6px)",
                WebkitBackdropFilter: "blur(6px)",
              }}
            >
              <p className="rounded-full border border-vc-panel-border bg-vc-white/90 px-3 py-0.5 text-[12px] font-medium text-vc-ink">
                Riwayat 23 hari sebelumnya
              </p>
              <Link
                href="/paket"
                className="vc-btn-primary min-h-[38px] px-4 text-[13px]"
              >
                <Lock size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Buka dengan Plus</span>
              </Link>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <figcaption className="text-[13px] font-normal text-vc-gray-dark">
          {isPartialLock
            ? "Paket Gratis menampilkan riwayat 7 hari terakhir (kurir Reguler)."
            : "Total bayar harian 30 hari dihitung memakai kurir Reguler termasuk ongkir, biaya layanan, dan syarat voucher aktif."}
        </figcaption>
        <button
          type="button"
          onClick={() => setShowTable((prev) => !prev)}
          aria-expanded={showTable}
          className="vc-btn-secondary min-h-[40px] px-4 text-[13px]"
        >
          <span>
            {showTable
              ? "Sembunyikan tabel data"
              : `Lihat tabel data ${rangeDaysFull}`}
          </span>
          {showTable ? (
            <ChevronUp size={14} strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <ChevronDown size={14} strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>
      </div>

      {showTable && (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={tableCaptionId}
          className="vc-table-wrapper max-h-64 border-t border-vc-hairline pt-3"
        >
          <table className="w-full border-collapse text-left text-[13px]">
            <caption
              id={tableCaptionId}
              className="border-b border-vc-hairline pb-2.5 text-left text-[13px] font-medium text-vc-gray-dark"
            >
              Data riwayat harga total {rangeDaysFull} — {storeName}
            </caption>
            <thead className="border-b border-vc-hairline">
              <tr>
                <th
                  scope="col"
                  className="py-2.5 pr-4 font-medium text-vc-gray-dark"
                >
                  Tanggal
                </th>
                <th
                  scope="col"
                  className="px-4 py-2.5 text-right font-medium text-vc-gray-dark"
                >
                  Harga Etalase
                </th>
                <th
                  scope="col"
                  className="py-2.5 pl-4 text-right font-medium text-vc-gray-dark"
                >
                  Total Bayar
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-vc-hairline">
              {[...visiblePoints].reverse().map((p) => (
                <tr key={p.date}>
                  <th
                    scope="row"
                    className="py-2.5 pr-4 font-normal text-vc-ink"
                  >
                    {formatFullDateId(p.date)}
                  </th>
                  <td className="font-num px-4 py-2.5 text-right font-normal text-vc-gray-dark">
                    {formatRupiah(p.listedPrice)}
                  </td>
                  <td className="font-num py-2.5 pl-4 text-right font-medium text-vc-ink">
                    {formatRupiah(p.totalPrice)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </figure>
  );
}
