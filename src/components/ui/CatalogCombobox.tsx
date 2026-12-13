"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import { ProductImage } from "@/components/ui/ProductImage";

export interface CatalogComboboxItem {
  id: string;
  label: string;
  group?: string;
  subtitle?: string;
  priceLabel: string;
  imageSlug?: string;
}

interface CatalogComboboxProps {
  items: CatalogComboboxItem[];
  selectedId?: string | null;
  onSelect: (item: CatalogComboboxItem) => void;
  label: string;
  placeholder?: string;
  emptyText?: string;
  grouped?: boolean;
  hideLabel?: boolean;
  className?: string;
}

export function CatalogCombobox({
  items,
  selectedId,
  onSelect,
  label,
  placeholder = "Ketik nama produk...",
  emptyText = "Produk tidak ditemukan.",
  grouped = false,
  hideLabel = false,
  className = "",
}: CatalogComboboxProps) {
  const inputId = useId();
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedId) ?? null,
    [items, selectedId]
  );

  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const displayValue = isOpen ? query : selectedItem?.label ?? query;

  const filtered = useMemo(() => {
    const clean = query.trim().toLowerCase();
    if (!clean) return items;
    const terms = clean.split(/\s+/).filter(Boolean);
    return items.filter((item) => {
      const hay = `${item.label} ${item.group ?? ""} ${item.subtitle ?? ""}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  }, [items, query]);

  const groupedEntries = useMemo(() => {
    if (!grouped) {
      return [{ group: null as string | null, items: filtered }];
    }
    const map = new Map<string, CatalogComboboxItem[]>();
    for (const item of filtered) {
      const key = item.group ?? "Lainnya";
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    }
    return Array.from(map.entries()).map(([group, list]) => ({
      group,
      items: list,
    }));
  }, [filtered, grouped]);

  // Flat list aligned with grouped display order for keyboard navigation
  const flatOrdered = useMemo(
    () => groupedEntries.flatMap((g) => g.items),
    [groupedEntries]
  );

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setActiveIndex(-1);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const chooseItem = (item: CatalogComboboxItem) => {
    onSelect(item);
    setQuery("");
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIsOpen(true);
      setActiveIndex((prev) =>
        flatOrdered.length === 0 ? -1 : (prev + 1) % flatOrdered.length
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIsOpen(true);
      setActiveIndex((prev) =>
        flatOrdered.length === 0
          ? -1
          : prev <= 0
            ? flatOrdered.length - 1
            : prev - 1
      );
    } else if (e.key === "Escape") {
      setIsOpen(false);
      setActiveIndex(-1);
      setQuery("");
    } else if (e.key === "Enter" && isOpen) {
      e.preventDefault();
      const target =
        activeIndex >= 0 ? flatOrdered[activeIndex] : flatOrdered[0];
      if (target) {
        chooseItem(target);
      }
    }
  };

  return (
    <div ref={containerRef} className={`relative min-w-0 w-full ${className}`}>
      <label
        htmlFor={inputId}
        className={
          hideLabel
            ? "visually-hidden"
            : "block text-[13px] font-medium text-vc-ink mb-1.5"
        }
      >
        {label}
      </label>

      <div className="relative min-w-0 w-full">
        <Search
          size={16}
          strokeWidth={1.75}
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-vc-gray-dark"
        />
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          aria-controls={listboxId}
          aria-activedescendant={
            isOpen && activeIndex >= 0
              ? `${listboxId}-opt-${activeIndex}`
              : undefined
          }
          autoComplete="off"
          value={displayValue}
          placeholder={placeholder}
          onFocus={() => {
            setIsOpen(true);
            setQuery("");
            setActiveIndex(-1);
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            setActiveIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          className="vc-input min-h-[44px] w-full min-w-0 pl-10 pr-14 text-[14px] font-normal text-vc-ink placeholder:text-vc-gray-dark/75"
        />

        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setActiveIndex(-1);
              }}
              aria-label="Hapus pencarian"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-vc-gray-dark hover:bg-vc-ink/10 hover:text-vc-ink cursor-pointer"
            >
              <X size={14} strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            aria-label={isOpen ? "Tutup daftar produk" : "Buka daftar produk"}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setIsOpen((prev) => !prev);
              setQuery("");
            }}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-vc-gray-dark hover:bg-vc-ink/10 hover:text-vc-ink cursor-pointer"
          >
            <ChevronDown
              size={15}
              strokeWidth={1.75}
              aria-hidden="true"
              className={isOpen ? "rotate-180 transition-transform" : "transition-transform"}
            />
          </button>
        </div>
      </div>

      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={label}
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 max-h-72 overflow-y-auto rounded-[20px] border border-vc-panel-border bg-vc-white p-2 shadow-lg"
        >
          {flatOrdered.length === 0 ? (
            <p className="px-3 py-3 text-[13px] font-normal text-vc-gray-dark">
              {emptyText}
            </p>
          ) : (
            groupedEntries.map((section) => (
              <div key={section.group ?? "all"} className="mb-1 last:mb-0">
                {section.group && (
                  <p className="px-3 pt-2 pb-1 text-[11px] font-bold text-vc-gray">
                    {section.group}
                  </p>
                )}
                {section.items.map((item) => {
                  const flatIdx = flatOrdered.indexOf(item);
                  const isHighlighted = flatIdx === activeIndex;
                  const isSelected = item.id === selectedId;

                  return (
                    <button
                      key={item.id}
                      id={`${listboxId}-opt-${flatIdx}`}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => chooseItem(item)}
                      className={`flex w-full min-h-[42px] items-center justify-between gap-3 rounded-[14px] px-3 py-2 text-left transition-colors cursor-pointer ${
                        isHighlighted
                          ? "bg-vc-blue text-vc-white"
                          : isSelected
                            ? "bg-vc-blue-soft/45 text-vc-ink"
                            : "text-vc-ink hover:bg-vc-blue-soft/30"
                      }`}
                    >
                      <span className="flex min-w-0 flex-1 items-center gap-2.5">
                        {item.imageSlug && (
                          <ProductImage
                            slug={item.imageSlug}
                            alt={item.label}
                            size="xs"
                            lowPriority
                          />
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-medium">
                            {item.label}
                          </span>
                          {item.subtitle && (
                            <span
                              className={`block truncate text-[11px] font-normal ${
                                isHighlighted
                                  ? "text-vc-white/80"
                                  : "text-vc-gray-dark"
                              }`}
                            >
                              {item.subtitle}
                            </span>
                          )}
                        </span>
                      </span>
                      <span
                        className={`font-num shrink-0 whitespace-nowrap text-[13px] font-bold ${
                          isHighlighted ? "text-vc-white" : "text-vc-ink"
                        }`}
                      >
                        {item.priceLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
