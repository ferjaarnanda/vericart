"use client";

import { useEffect, useState } from "react";
import type { TrustBand } from "@/lib/engine";

interface TrustScoreRingProps {
  score: number;
  band: TrustBand;
  bandLabel: string;
  size?: number;
}

const BAND_STROKE: Record<TrustBand, string> = {
  terpercaya: "#1153ED",
  cukup_aman: "#1153ED",
  waspada: "#131415",
  berisiko: "#131415",
};

const BAND_TEXT: Record<TrustBand, string> = {
  terpercaya: "text-vc-blue",
  cukup_aman: "text-vc-blue",
  waspada: "text-vc-ink",
  berisiko: "text-vc-ink",
};

export function TrustScoreRing({
  score,
  band,
  bandLabel,
  size = 148,
}: TrustScoreRingProps) {
  const [displayScore, setDisplayScore] = useState(score);
  const [animatedRatio, setAnimatedRatio] = useState(score / 100);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      return;
    }

    let rafId = 0;
    const duration = 680;
    const start = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.round(score * eased));
      setAnimatedRatio((score / 100) * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [score]);

  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - animatedRatio);

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={`Trust Score ${score} dari 100, kategori ${bandLabel}`}
        className="-rotate-90"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(19, 20, 21, 0.12)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={BAND_STROKE[band]}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-num text-[32px] font-bold leading-none text-vc-ink">
          {displayScore}
        </span>
        <span className="font-num mt-1 text-[12px] font-normal text-vc-gray-dark">
          dari 100
        </span>
        <span className={`mt-1 text-[12px] font-medium ${BAND_TEXT[band]}`}>
          {bandLabel}
        </span>
      </div>
    </div>
  );
}
