"use client";

import { useState } from "react";
import Image from "next/image";
import { Ear, Headphones, Tablet } from "lucide-react";
import type { CategoryId } from "@/lib/engine";
import {
  getAvailableProductImageSrc,
  getProductImageMeta,
} from "@/lib/product-images";

export type ProductImageSize = "xs" | "sm" | "md" | "lg" | "fluid";

interface ProductImageProps {
  slug: string;
  alt?: string;
  category?: CategoryId;
  size?: ProductImageSize;
  priority?: boolean;
  lowPriority?: boolean;
  sizes?: string;
  className?: string;
}

const SIZE_PRESETS: Record<
  ProductImageSize,
  {
    boxClass: string;
    radiusClass: string;
    imgPadding: string;
    iconSize: number;
    showLabel: boolean;
    defaultSizes: string;
  }
> = {
  xs: {
    boxClass: "h-8 w-8",
    radiusClass: "rounded-[10px]",
    imgPadding: "p-0.5",
    iconSize: 15,
    showLabel: false,
    defaultSizes: "32px",
  },
  sm: {
    boxClass: "h-14 w-14",
    radiusClass: "rounded-[16px]",
    imgPadding: "p-1",
    iconSize: 20,
    showLabel: false,
    defaultSizes: "56px",
  },
  md: {
    boxClass: "h-[72px] w-[72px]",
    radiusClass: "rounded-[16px]",
    imgPadding: "p-1.5",
    iconSize: 22,
    showLabel: true,
    defaultSizes: "72px",
  },
  lg: {
    boxClass: "w-[220px] sm:w-[280px] lg:w-[320px]",
    radiusClass: "rounded-[16px]",
    imgPadding: "p-4",
    iconSize: 44,
    showLabel: true,
    defaultSizes: "(max-width: 640px) 220px, (max-width: 1024px) 280px, 320px",
  },
  fluid: {
    boxClass: "w-full",
    radiusClass: "rounded-[16px]",
    imgPadding: "p-2",
    iconSize: 24,
    showLabel: true,
    defaultSizes: "(max-width: 640px) 30vw, 120px",
  },
};

function CategoryIcon({
  category,
  size,
}: {
  category: CategoryId;
  size: number;
}) {
  if (category === "antigores-tablet") {
    return (
      <Tablet
        size={size}
        strokeWidth={1.5}
        aria-hidden="true"
        className="text-vc-gray"
      />
    );
  }
  if (category === "silikon-earphone") {
    return (
      <Ear
        size={size}
        strokeWidth={1.5}
        aria-hidden="true"
        className="text-vc-gray"
      />
    );
  }
  return (
    <Headphones
      size={size}
      strokeWidth={1.5}
      aria-hidden="true"
      className="text-vc-gray"
    />
  );
}

export function ProductImage({
  slug,
  alt,
  category,
  size = "md",
  priority = false,
  lowPriority = false,
  sizes,
  className = "",
}: ProductImageProps) {
  const [erroredSrc, setErroredSrc] = useState<string | null>(null);

  const meta = getProductImageMeta(slug);
  const src = getAvailableProductImageSrc(slug);
  const resolvedCategory: CategoryId =
    category ?? meta?.category ?? "bantalan-headphone";
  const resolvedAlt = alt ?? meta?.name ?? slug;
  const shortModel = meta?.shortModel ?? "";

  const preset = SIZE_PRESETS[size];
  const showImage = Boolean(src) && erroredSrc !== src;

  if (showImage && src) {
    return (
      <div
        className={`relative aspect-square shrink-0 overflow-hidden border border-vc-panel-border bg-vc-white ${preset.radiusClass} ${preset.boxClass} ${className}`}
      >
        <Image
          src={src}
          alt={resolvedAlt}
          fill
          sizes={sizes ?? preset.defaultSizes}
          priority={priority}
          loading={priority ? undefined : "lazy"}
          fetchPriority={priority ? "high" : lowPriority ? "low" : undefined}
          onError={() => setErroredSrc(src)}
          className={`object-contain ${preset.imgPadding}`}
        />
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={resolvedAlt}
      className={`relative flex aspect-square shrink-0 flex-col items-center justify-center gap-1 overflow-hidden border border-vc-panel-border bg-[#EEF1F5] px-1.5 text-center select-none ${preset.radiusClass} ${preset.boxClass} ${className}`}
    >
      <CategoryIcon category={resolvedCategory} size={preset.iconSize} />
      {preset.showLabel && shortModel && (
        <span
          aria-hidden="true"
          className={`max-w-full truncate font-medium leading-tight text-vc-gray ${
            size === "lg" ? "text-[13px] mt-1" : "text-[10px]"
          }`}
        >
          {shortModel}
        </span>
      )}
    </div>
  );
}
