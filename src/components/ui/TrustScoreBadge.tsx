import {
  CircleCheck,
  OctagonX,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import type { TrustBand } from "@/lib/engine";

interface TrustScoreBadgeProps {
  score?: number;
  rangeLabel?: string;
  band: TrustBand;
  bandLabel: string;
  size?: "sm" | "md";
}

const BAND_CONFIG: Record<
  TrustBand,
  {
    className: string;
    Icon: typeof ShieldCheck;
  }
> = {
  terpercaya: {
    className:
      "bg-[#1153ED] text-white border-[1.5px] border-solid border-[rgba(19,20,21,0.85)]",
    Icon: ShieldCheck,
  },
  cukup_aman: {
    className:
      "bg-[#C9D9FF] text-[#131415] border-[1.5px] border-solid border-[rgba(19,20,21,0.85)]",
    Icon: CircleCheck,
  },
  waspada: {
    className:
      "bg-white text-[#131415] border-[1.5px] border-dashed border-[rgba(19,20,21,0.85)]",
    Icon: TriangleAlert,
  },
  berisiko: {
    className:
      "bg-[#131415] text-white border-[1.5px] border-solid border-[rgba(19,20,21,0.85)]",
    Icon: OctagonX,
  },
};

export function TrustScoreBadge({
  score,
  rangeLabel,
  band,
  bandLabel,
  size = "sm",
}: TrustScoreBadgeProps) {
  const { className, Icon } = BAND_CONFIG[band];
  const padding =
    size === "md" ? "px-3 py-1 text-[13px]" : "px-2.5 py-0.5 text-[12px]";
  const iconSize = size === "md" ? 14 : 13;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium whitespace-nowrap ${padding} ${className}`}
    >
      <Icon size={iconSize} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
      {typeof score === "number" && (
        <span className="font-num font-bold">{score}</span>
      )}
      <span>{bandLabel}</span>
      {rangeLabel && (
        <span className="font-num opacity-85">({rangeLabel})</span>
      )}
    </span>
  );
}
