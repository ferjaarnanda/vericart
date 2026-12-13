"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Lock } from "lucide-react";

interface LockedFeatureProps {
  locked: boolean;
  children: ReactNode;
  title?: string;
  description?: string;
  ctaLabel?: string;
  ctaHref?: string;
  compact?: boolean;
  className?: string;
}

export function LockedFeature({
  locked,
  children,
  title,
  description,
  ctaLabel = "Buka dengan Plus",
  ctaHref = "/paket",
  compact = false,
  className = "",
}: LockedFeatureProps) {
  if (!locked) {
    return <>{children}</>;
  }

  return (
    <div
      className={`relative overflow-hidden ${
        compact ? "min-h-[60px]" : "min-h-[156px]"
      } flex flex-col justify-center ${className}`}
    >
      <div
        aria-hidden="true"
        inert={true}
        className="select-none pointer-events-none blur-[6px] opacity-65 w-full"
      >
        {children}
      </div>

      <div
        className={`absolute inset-0 z-10 flex flex-col items-center justify-center text-center ${
          compact ? "gap-2 p-2.5" : "gap-2.5 p-4 sm:p-5"
        }`}
      >
        {title && (
          <p
            className={`max-w-[34ch] rounded-full border border-vc-panel-border bg-vc-white/90 px-4 py-1 text-vc-ink ${
              compact ? "text-[13px] font-bold" : "text-[14px] font-bold"
            }`}
          >
            {title}
          </p>
        )}
        {description && (
          <p className="max-w-[42ch] rounded-full bg-vc-white/85 px-3.5 py-1 text-[12px] font-normal text-vc-gray-dark">
            {description}
          </p>
        )}
        <Link
          href={ctaHref}
          className={`vc-btn-primary ${
            compact ? "min-h-[38px] px-4 text-[13px]" : "px-5 text-[14px]"
          }`}
        >
          <Lock size={14} strokeWidth={1.75} aria-hidden="true" />
          <span>{ctaLabel}</span>
        </Link>
      </div>
    </div>
  );
}
