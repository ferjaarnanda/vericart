"use client";

import { Heart } from "lucide-react";
import { useVeriCartStore } from "@/lib/store/useVeriCartStore";

interface FavoriteButtonProps {
  productSlug: string;
  productName: string;
  showLabel?: boolean;
  className?: string;
}

export function FavoriteButton({
  productSlug,
  productName,
  showLabel = false,
  className = "",
}: FavoriteButtonProps) {
  const hydrated = useVeriCartStore((s) => s.hydrated);
  const favorites = useVeriCartStore((s) => s.favorites);
  const toggleFavorite = useVeriCartStore((s) => s.toggleFavorite);

  const isFav = hydrated && favorites.includes(productSlug);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFavorite(productSlug);
      }}
      aria-pressed={isFav}
      aria-label={
        isFav
          ? `Hapus ${productName} dari favorit`
          : `Simpan ${productName} ke favorit`
      }
      className={`touch-target vc-control-lift inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border-[1.5px] border-vc-ink cursor-pointer ${
        showLabel ? "px-5 text-[14px] font-medium" : "min-w-[44px] px-2.5"
      } ${
        isFav
          ? "bg-vc-blue text-vc-white hover:bg-vc-blue-hover"
          : "bg-vc-white/70 text-vc-ink hover:bg-vc-white"
      } ${className}`}
    >
      <Heart
        size={17}
        strokeWidth={1.75}
        fill={isFav ? "currentColor" : "none"}
        aria-hidden="true"
      />
      {showLabel && <span>{isFav ? "Tersimpan" : "Favorit"}</span>}
    </button>
  );
}
