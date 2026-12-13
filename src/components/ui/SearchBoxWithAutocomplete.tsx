"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { formatRupiah } from "@/lib/engine";
import type { SearchSuggestion } from "@/lib/providers";

interface SearchBoxWithAutocompleteProps {
  initialQuery?: string;
  placeholder?: string;
  label?: string;
  onSubmitQuery?: (query: string) => void;
  buttonLabel?: string;
  variant?: "solid" | "glass";
}

export function SearchBoxWithAutocomplete({
  initialQuery = "",
  placeholder = "Cari bantalan XM5, antigores iPad, silikon...",
  label = "Cari produk aksesori elektronik",
  onSubmitQuery,
  buttonLabel = "Bandingkan",
  variant = "solid",
}: SearchBoxWithAutocompleteProps) {
  const router = useRouter();
  const inputId = useId();
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);

  const [value, setValue] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ suggest: "true", q: value.trim() });
        const res = await fetch(`/api/search?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as { suggestions?: SearchSuggestion[] };
        setSuggestions(data.suggestions ?? []);
      } catch {
        // Ignore aborted fetch
      }
    }, 140);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const triggerSearch = (queryText: string) => {
    setIsOpen(false);
    setActiveIndex(-1);
    if (onSubmitQuery) {
      onSubmitQuery(queryText);
    } else {
      const qs = queryText.trim()
        ? `?q=${encodeURIComponent(queryText.trim())}`
        : "";
      router.push(`/cari${qs}`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIsOpen(true);
      setActiveIndex((prev) =>
        suggestions.length === 0 ? -1 : (prev + 1) % suggestions.length
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        suggestions.length === 0
          ? -1
          : prev <= 0
            ? suggestions.length - 1
            : prev - 1
      );
    } else if (e.key === "Escape") {
      setIsOpen(false);
      setActiveIndex(-1);
    } else if (e.key === "Enter" && activeIndex >= 0 && suggestions[activeIndex]) {
      e.preventDefault();
      const chosen = suggestions[activeIndex];
      setIsOpen(false);
      router.push(`/produk/${chosen.slug}`);
    }
  };

  const isGlass = variant === "glass";

  return (
    <div ref={containerRef} className="relative w-full">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          triggerSearch(value);
        }}
        className={
          isGlass
            ? "vc-control-outline flex flex-col gap-2.5 rounded-[28px] sm:rounded-full bg-vc-white/85 p-2 backdrop-blur-xl sm:flex-row sm:items-center"
            : "flex flex-col gap-2.5 sm:flex-row sm:items-center"
        }
      >
        <label htmlFor={inputId} className="visually-hidden">
          {label}
        </label>
        <div className="relative flex-1">
          <Search
            size={18}
            strokeWidth={1.75}
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-vc-gray-dark"
          />
          <input
            id={inputId}
            type="text"
            role="combobox"
            aria-expanded={isOpen && suggestions.length > 0}
            aria-autocomplete="list"
            aria-controls={listboxId}
            aria-activedescendant={
              activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined
            }
            autoComplete="off"
            value={value}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              setValue(e.target.value);
              setIsOpen(true);
              setActiveIndex(-1);
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className={`w-full min-h-[46px] pl-11 pr-10 text-[15px] font-normal text-vc-ink placeholder:text-vc-gray-dark/75 ${
              isGlass
                ? "rounded-full border-0 bg-transparent"
                : "vc-input"
            }`}
          />
          {value && (
            <button
              type="button"
              onClick={() => {
                setValue("");
                setActiveIndex(-1);
                if (onSubmitQuery) onSubmitQuery("");
              }}
              aria-label="Hapus kata kunci pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-vc-gray-dark hover:bg-vc-ink/10 hover:text-vc-ink cursor-pointer"
            >
              <X size={16} strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
        </div>

        <button
          type="submit"
          className="vc-btn-primary min-h-[46px] shrink-0 px-6 text-[15px]"
        >
          {buttonLabel}
        </button>
      </form>

      {isOpen && suggestions.length > 0 && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Saran produk"
          className="absolute left-0 right-0 top-[calc(100%+8px)] z-30 max-h-80 overflow-y-auto rounded-[20px] border border-vc-panel-border bg-vc-white p-2 shadow-lg"
        >
          {suggestions.map((item, idx) => {
            const isHighlighted = idx === activeIndex;
            return (
              <li
                key={item.slug}
                id={`${listboxId}-opt-${idx}`}
                role="option"
                aria-selected={isHighlighted}
              >
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setIsOpen(false);
                    router.push(`/produk/${item.slug}`);
                  }}
                  className={`flex w-full min-h-[44px] items-center justify-between gap-4 rounded-full px-4 py-2 text-left transition-colors cursor-pointer ${
                    isHighlighted
                      ? "bg-vc-blue text-vc-white"
                      : "hover:bg-vc-blue-soft/40 text-vc-ink"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-medium">{item.name}</p>
                    <p
                      className={`text-[12px] font-normal ${
                        isHighlighted ? "text-vc-white/80" : "text-vc-gray-dark"
                      }`}
                    >
                      {item.categoryLabel}
                    </p>
                  </div>
                  <span
                    className={`font-num shrink-0 text-[14px] font-medium ${
                      isHighlighted ? "text-vc-white" : "text-vc-ink"
                    }`}
                  >
                    {formatRupiah(item.bestTotal)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
