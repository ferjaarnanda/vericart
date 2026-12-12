"use client";

import { useId, useMemo, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import {
  formatFullDateId,
  formatRupiah,
  formatShortDateId,
  type PriceHistoryPoint,
} from "@/lib/engine";

interface PriceHistoryChartProps {
  points: PriceHistoryPoint[];
  storeName: string;
}

export function PriceHistoryChart({
  points,
  storeName,
}: PriceHistoryChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);
  const tableCaptionId = useId();

  const stats = useMemo(() => {
    if (points.length === 0) {
      return { min: 0, max: 0, avg: 0, minIdx: 0, maxIdx: 0 };
    }
    let min = points[0].totalPrice;
    let max = points[0].totalPrice;
    let minIdx = 0;
    let maxIdx = 0;
    let sum = 0;
    points.forEach((p, idx) => {
      sum += p.totalPrice;
      if (p.totalPrice < min) {
        min = p.totalPrice;
        minIdx = idx;
      }
      if (p.totalPrice > max) {
        max = p.totalPrice;
        maxIdx = idx;
      }
    });
    return {
      min,
      max,
      avg: Math.round(sum / points.length),
      minIdx,
      maxIdx,
    };
  }, [points]);

  if (points.length === 0) {
    return (
      <p className="text-[14px] font-normal text-vc-gray-dark">
        Riwayat harga 30 hari belum tersedia.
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

  const valueSpread = Math.max(10000, stats.max - stats.min);
  const domainMin = stats.min - valueSpread * 0.16;
  const domainMax = stats.max + valueSpread * 0.16;
  const domainRange = domainMax - domainMin;

  const getX = (idx: number) =>
    padLeft + (idx / Math.max(1, points.length - 1)) * plotWidth;
  const getY = (val: number) =>
    padTop + ((domainMax - val) / domainRange) * plotHeight;

  const coords = points.map((p, idx) => ({
    x: getX(idx),
    y: getY(p.totalPrice),
    point: p,
  }));

  const pathD = coords
    .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");

  const avgY = getY(stats.avg);
  const minY = getY(stats.min);
  const maxY = getY(stats.max);

  const tickIndices = Array.from(
    new Set([
      0,
      Math.floor(points.length * 0.33),
      Math.floor(points.length * 0.66),
      points.length - 1,
    ])
  );

  const selected =
    activeIndex !== null && coords[activeIndex] ? coords[activeIndex] : null;

  return (
    <figure className="space-y-4">
      <div className="grid grid-cols-3 gap-3 border-y border-vc-hairline py-3.5">
        <div>
          <p className="text-[12px] font-normal text-vc-gray-dark">Terendah 30 hr</p>
          <p className="font-num mt-0.5 text-[16px] font-bold text-vc-ink">
            {formatRupiah(stats.min)}
          </p>
        </div>
        <div>
          <p className="text-[12px] font-normal text-vc-gray-dark">Rata-rata</p>
          <p className="font-num mt-0.5 text-[16px] font-bold text-vc-ink">
            {formatRupiah(stats.avg)}
          </p>
        </div>
        <div>
          <p className="text-[12px] font-normal text-vc-gray-dark">Tertinggi 30 hr</p>
          <p className="font-num mt-0.5 text-[16px] font-bold text-vc-gray-dark">
            {formatRupiah(stats.max)}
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
              Arahkan kursor atau gunakan Tab ke titik grafik untuk melihat rincian harga harian ({storeName}).
            </span>
          )}
        </div>

        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Grafik riwayat harga total 30 hari di ${storeName}. Terendah ${formatRupiah(
            stats.min
          )}, rata-rata ${formatRupiah(stats.avg)}, tertinggi ${formatRupiah(
            stats.max
          )}.`}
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

          <text x={padLeft + 4} y={Math.max(12, maxY - 5)} fill="#4B5666" fontSize="11" fontWeight="500">
            Maks
          </text>
          <text x={padLeft + 4} y={avgY - 5} fill="#4B5666" fontSize="11" fontWeight="500">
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

          <path
            d={pathD}
            fill="none"
            stroke="#1153ED"
            strokeWidth="2.25"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="vc-chart-line"
          />

          <circle
            cx={coords[stats.minIdx].x}
            cy={coords[stats.minIdx].y}
            r="4.5"
            fill="#1153ED"
            stroke="#FFFFFF"
            strokeWidth="2"
          />
          <circle
            cx={coords[stats.maxIdx].x}
            cy={coords[stats.maxIdx].y}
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

          {coords.map((c, idx) => (
            <circle
              key={c.point.date}
              cx={c.x}
              cy={c.y}
              r="11"
              fill="transparent"
              tabIndex={idx % 5 === 0 || idx === coords.length - 1 ? 0 : -1}
              role="button"
              aria-label={`${formatFullDateId(c.point.date)}: total ${formatRupiah(
                c.point.totalPrice
              )}`}
              onMouseEnter={() => setActiveIndex(idx)}
              onFocus={() => setActiveIndex(idx)}
              onClick={() => setActiveIndex(idx)}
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
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <figcaption className="text-[13px] font-normal text-vc-gray-dark">
          Total bayar harian dihitung memakai kurir Reguler termasuk ongkir, biaya layanan, dan
          syarat voucher aktif.
        </figcaption>
        <button
          type="button"
          onClick={() => setShowTable((prev) => !prev)}
          aria-expanded={showTable}
          className="vc-btn-secondary min-h-[40px] px-4 text-[13px]"
        >
          <span>{showTable ? "Sembunyikan tabel data" : "Lihat tabel data 30 hari"}</span>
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
              Data riwayat harga total 30 hari — {storeName}
            </caption>
            <thead className="border-b border-vc-hairline">
              <tr>
                <th scope="col" className="py-2.5 pr-4 font-medium text-vc-gray-dark">
                  Tanggal
                </th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium text-vc-gray-dark">
                  Harga Etalase
                </th>
                <th scope="col" className="py-2.5 pl-4 text-right font-medium text-vc-gray-dark">
                  Total Bayar
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-vc-hairline">
              {[...points].reverse().map((p) => (
                <tr key={p.date}>
                  <th scope="row" className="py-2.5 pr-4 font-normal text-vc-ink">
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
