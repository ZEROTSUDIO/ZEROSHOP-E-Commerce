"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, SlidersHorizontal, X } from "lucide-react";
import type { ProductCategory, ProductWithVariants } from "@/types/database";
import { useCart } from "@/context/CartContext";
import { cn } from "@/lib/format";
import { ProductCard } from "@/components/store/ProductCard";

const CATEGORY_OPTIONS: Array<{ value: ProductCategory; label: string }> = [
  { value: "tees", label: "Tees" },
  { value: "hoodies", label: "Hoodies" },
  { value: "mousepads", label: "Mousepads" },
  { value: "keychains", label: "Keychains" },
];

const SIZE_OPTIONS = ["XS", "S", "M", "L", "XL", "XXL"] as const;

const COLOR_OPTIONS: Array<{
  key: string;
  label: string;
  hex: string;
  matchHexes: string[];
}> = [
  { key: "black", label: "Black", hex: "#0A090D", matchHexes: ["#0A090D", "#0A0812"] },
  { key: "white", label: "White", hex: "#FFFFFF", matchHexes: ["#FFFFFF"] },
  { key: "violet", label: "Violet", hex: "#7C3AED", matchHexes: ["#7C3AED"] },
  { key: "lilac", label: "Lilac", hex: "#C06BF0", matchHexes: ["#C06BF0"] },
  { key: "grey", label: "Grey", hex: "#9CA3AF", matchHexes: ["#9CA3AF"] },
];

const SORT_OPTIONS = [
  { value: "featured", label: "SORT: FEATURED" },
  { value: "newest", label: "SORT: NEWEST" },
  { value: "price_asc", label: "PRICE: LOW TO HIGH" },
  { value: "price_desc", label: "PRICE: HIGH TO LOW" },
] as const;

type SortKey = (typeof SORT_OPTIONS)[number]["value"];

const MAX_CATALOG_PRICE_USD = 80;
const PAGE_SIZE = 9;

interface ShopCatalogProps {
  products: ProductWithVariants[];
}

export function ShopCatalog({ products }: ShopCatalogProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { wishlist } = useCart();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Parse URL query params
  const selectedCategories = useMemo(() => {
    const raw = searchParams.get("category") ?? "";
    return raw
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
  }, [searchParams]);

  const selectedSize = (searchParams.get("size") ?? "").toUpperCase();
  const selectedColor = (searchParams.get("color") ?? "").toLowerCase();
  const maxPriceUsd = Math.min(
    MAX_CATALOG_PRICE_USD,
    Math.max(10, Number(searchParams.get("maxPrice")) || MAX_CATALOG_PRICE_USD)
  );
  const inStockOnly = searchParams.get("inStock") === "1";
  const wishlistOnly = searchParams.get("wishlist") === "1";
  const query = (searchParams.get("q") ?? "").trim();
  const sort = (searchParams.get("sort") as SortKey) || "featured";
  const currentPage = Math.max(1, Number(searchParams.get("page")) || 1);

  const updateParams = (
    updater: (params: URLSearchParams) => void,
    resetPage = true
  ) => {
    const next = new URLSearchParams(searchParams.toString());
    updater(next);
    if (resetPage) next.delete("page");
    const qs = next.toString();
    router.replace(qs ? `/shop?${qs}` : "/shop", { scroll: false });
  };

  const toggleCategory = (cat: ProductCategory) => {
    updateParams((params) => {
      const set = new Set(selectedCategories);
      if (set.has(cat)) set.delete(cat);
      else set.add(cat);
      if (set.size > 0) params.set("category", Array.from(set).join(","));
      else params.delete("category");
    });
  };

  const toggleSize = (size: string) => {
    updateParams((params) => {
      if (selectedSize === size) params.delete("size");
      else params.set("size", size);
    });
  };

  const toggleColor = (colorKey: string) => {
    updateParams((params) => {
      if (selectedColor === colorKey) params.delete("color");
      else params.set("color", colorKey);
    });
  };

  const handleMaxPriceChange = (val: number) => {
    updateParams((params) => {
      if (val >= MAX_CATALOG_PRICE_USD) params.delete("maxPrice");
      else params.set("maxPrice", String(val));
    });
  };

  const toggleInStock = () => {
    updateParams((params) => {
      if (inStockOnly) params.delete("inStock");
      else params.set("inStock", "1");
    });
  };

  const handleSortChange = (nextSort: SortKey) => {
    updateParams((params) => {
      if (nextSort === "featured") params.delete("sort");
      else params.set("sort", nextSort);
    });
  };

  const goToPage = (page: number) => {
    updateParams((params) => {
      if (page <= 1) params.delete("page");
      else params.set("page", String(page));
    }, false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const clearAllFilters = () => {
    router.replace("/shop", { scroll: false });
  };

  // Live category totals across the active catalog
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of products) {
      counts[p.category] = (counts[p.category] ?? 0) + 1;
    }
    return counts;
  }, [products]);

  // Filter + Sort products
  const filteredProducts = useMemo(() => {
    const qLower = query.toLowerCase();
    const colorConfig = COLOR_OPTIONS.find((c) => c.key === selectedColor);

    const list = products.filter((p) => {
      const variants = p.product_variants ?? [];
      const totalStock = variants.reduce((s, v) => s + v.stock_on_hand, 0);

      if (wishlistOnly && !wishlist.includes(p.slug)) return false;

      if (
        selectedCategories.length > 0 &&
        !selectedCategories.includes(p.category)
      ) {
        return false;
      }

      if (selectedSize) {
        const hasSize = variants.some(
          (v) => v.size.toUpperCase() === selectedSize && v.stock_on_hand > 0
        );
        if (!hasSize) return false;
      }

      if (colorConfig) {
        const hasColor = variants.some((v) =>
          colorConfig.matchHexes.includes(v.color_hex.toUpperCase())
        );
        if (!hasColor) return false;
      }

      if (p.price_cents > maxPriceUsd * 100) return false;

      if (inStockOnly && (p.badge === "sold_out" || totalStock <= 0)) {
        return false;
      }

      if (qLower) {
        const haystack = [
          p.name,
          p.category,
          p.sku,
          p.description,
          ...(p.tags ?? []),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(qLower)) return false;
      }

      return true;
    });

    const sorted = [...list];
    switch (sort) {
      case "price_asc":
        sorted.sort((a, b) => a.price_cents - b.price_cents);
        break;
      case "price_desc":
        sorted.sort((a, b) => b.price_cents - a.price_cents);
        break;
      case "newest":
        sorted.sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        break;
      case "featured":
      default:
        sorted.sort((a, b) => {
          if (a.featured !== b.featured) return a.featured ? -1 : 1;
          return a.id - b.id;
        });
        break;
    }

    return sorted;
  }, [
    products,
    wishlistOnly,
    wishlist,
    selectedCategories,
    selectedSize,
    selectedColor,
    maxPriceUsd,
    inStockOnly,
    query,
    sort,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProducts = filteredProducts.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const hasActiveFilters =
    selectedCategories.length > 0 ||
    Boolean(selectedSize) ||
    Boolean(selectedColor) ||
    maxPriceUsd < MAX_CATALOG_PRICE_USD ||
    inStockOnly ||
    wishlistOnly ||
    Boolean(query);

  // Dynamic heading & breadcrumb label
  const pageTitle = wishlistOnly
    ? "SAVED WISHLIST"
    : query
    ? `SEARCH: "${query.toUpperCase()}"`
    : selectedCategories.length === 1
    ? selectedCategories[0].toUpperCase()
    : "ALL MERCH";

  const filterPanelContent = (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b-2 border-ink">
        <span className="font-mono text-xs font-bold uppercase tracking-wider text-ink">
          FILTERS
        </span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="font-mono text-[10px] font-bold uppercase tracking-wider text-violet underline underline-offset-4 hover:text-violet-deep cursor-pointer"
          >
            CLEAR ALL
          </button>
        )}
      </div>

      {/* Category */}
      <div className="space-y-3">
        <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
          CATEGORY
        </h3>
        <div className="space-y-2.5">
          {CATEGORY_OPTIONS.map((cat) => {
            const checked = selectedCategories.includes(cat.value);
            const count = categoryCounts[cat.value] ?? 0;
            return (
              <label
                key={cat.value}
                className="flex items-center gap-2.5 cursor-pointer group select-none"
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => toggleCategory(cat.value)}
                  className={cn(
                    "w-4 h-4 border-2 border-ink flex items-center justify-center transition-colors cursor-pointer shrink-0",
                    checked
                      ? "bg-violet text-paper"
                      : "bg-paper group-hover:bg-paper-dim"
                  )}
                >
                  {checked && <Check className="w-3 h-3" strokeWidth={3} />}
                </button>
                <span
                  className={cn(
                    "font-body text-sm",
                    checked ? "font-bold text-ink" : "text-ink-soft group-hover:text-ink"
                  )}
                >
                  {cat.label} ({count})
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Size */}
      <div className="space-y-3">
        <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
          SIZE
        </h3>
        <div className="grid grid-cols-4 gap-2">
          {SIZE_OPTIONS.map((size) => {
            const active = selectedSize === size;
            return (
              <button
                key={size}
                type="button"
                onClick={() => toggleSize(size)}
                className={cn(
                  "h-9 border-2 border-ink font-mono text-xs font-bold uppercase transition-all cursor-pointer",
                  active
                    ? "bg-ink text-paper shadow-[2px_2px_0_#7C3AED]"
                    : "bg-paper text-ink hover:bg-paper-dim"
                )}
              >
                {size}
              </button>
            );
          })}
        </div>
      </div>

      {/* Color */}
      <div className="space-y-3">
        <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
          COLOR
        </h3>
        <div className="flex flex-wrap items-center gap-2.5">
          {COLOR_OPTIONS.map((c) => {
            const active = selectedColor === c.key;
            return (
              <button
                key={c.key}
                type="button"
                title={c.label}
                aria-label={`Filter by ${c.label}`}
                aria-pressed={active}
                onClick={() => toggleColor(c.key)}
                className={cn(
                  "w-7 h-7 border-2 border-ink transition-transform cursor-pointer",
                  active
                    ? "ring-2 ring-violet ring-offset-2 scale-105"
                    : "hover:scale-105"
                )}
                style={{ backgroundColor: c.hex }}
              />
            );
          })}
        </div>
      </div>

      {/* Price Range */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
            PRICE RANGE
          </h3>
          <span className="font-mono text-[11px] font-bold text-ink tabular-nums">
            $0 – ${maxPriceUsd} USD
          </span>
        </div>
        <input
          type="range"
          min={10}
          max={MAX_CATALOG_PRICE_USD}
          step={2}
          value={maxPriceUsd}
          onChange={(e) => handleMaxPriceChange(Number(e.target.value))}
          aria-label="Maximum price in USD"
          className="w-full accent-violet cursor-pointer"
        />
        <div className="flex justify-between font-mono text-[10px] text-ink-soft">
          <span>$10</span>
          <span>${MAX_CATALOG_PRICE_USD}</span>
        </div>
      </div>

      {/* In Stock Only */}
      <div className="pt-4 border-t-2 border-ink">
        <label className="flex items-center gap-2.5 cursor-pointer group select-none">
          <button
            type="button"
            role="checkbox"
            aria-checked={inStockOnly}
            onClick={toggleInStock}
            className={cn(
              "w-4 h-4 border-2 border-ink flex items-center justify-center transition-colors cursor-pointer shrink-0",
              inStockOnly
                ? "bg-violet text-paper"
                : "bg-paper group-hover:bg-paper-dim"
            )}
          >
            {inStockOnly && <Check className="w-3 h-3" strokeWidth={3} />}
          </button>
          <span className="font-body text-sm font-bold text-ink">
            In stock only
          </span>
        </label>
      </div>
    </div>
  );

  return (
    <div className="bg-paper text-ink">
      {/* Top Page Title & Sort Bar */}
      <div className="border-b-2 border-ink bg-paper">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-7 space-y-3">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-ink-soft"
          >
            <Link href="/" className="hover:text-violet transition-colors">
              HOME
            </Link>
            <span>/</span>
            <Link href="/shop" className="hover:text-violet transition-colors">
              SHOP
            </Link>
            <span>/</span>
            <span className="font-bold text-ink">{pageTitle}</span>
          </nav>

          {/* Title + Count + Sort */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-4xl sm:text-5xl uppercase tracking-wide text-ink leading-none">
                {pageTitle}
              </h1>
              <span className="inline-flex items-center px-2.5 py-1 border-2 border-ink bg-paper font-mono text-xs font-bold uppercase tabular-nums">
                {filteredProducts.length}{" "}
                {filteredProducts.length === 1 ? "ITEM" : "ITEMS"}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              {/* Mobile Filter Trigger */}
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="lg:hidden h-10 px-3.5 border-2 border-ink bg-paper font-mono text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 hover:bg-paper-dim cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                FILTERS
              </button>

              {/* Sort Dropdown */}
              <div className="relative">
                <select
                  aria-label="Sort products"
                  value={sort}
                  onChange={(e) => handleSortChange(e.target.value as SortKey)}
                  className="h-10 pl-3.5 pr-9 border-2 border-ink bg-paper font-mono text-xs font-bold uppercase tracking-wider text-ink appearance-none cursor-pointer focus:outline-none focus:border-violet"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs font-bold text-ink"
                >
                  ▾
                </span>
              </div>
            </div>
          </div>

          {/* Active Filter Chips */}
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              {wishlistOnly && (
                <button
                  type="button"
                  onClick={() => updateParams((p) => p.delete("wishlist"))}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-lilac text-ink border-2 border-ink font-mono text-[10px] font-bold uppercase cursor-pointer"
                >
                  WISHLIST ONLY <X className="w-3 h-3" />
                </button>
              )}
              {query && (
                <button
                  type="button"
                  onClick={() => updateParams((p) => p.delete("q"))}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-lilac text-ink border-2 border-ink font-mono text-[10px] font-bold uppercase cursor-pointer"
                >
                  SEARCH: {query} <X className="w-3 h-3" />
                </button>
              )}
              {selectedCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat as ProductCategory)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-paper-dim text-ink border-2 border-ink font-mono text-[10px] font-bold uppercase cursor-pointer hover:bg-lilac"
                >
                  {cat} <X className="w-3 h-3" />
                </button>
              ))}
              {selectedSize && (
                <button
                  type="button"
                  onClick={() => toggleSize(selectedSize)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-paper-dim text-ink border-2 border-ink font-mono text-[10px] font-bold uppercase cursor-pointer hover:bg-lilac"
                >
                  SIZE: {selectedSize} <X className="w-3 h-3" />
                </button>
              )}
              {selectedColor && (
                <button
                  type="button"
                  onClick={() => toggleColor(selectedColor)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-paper-dim text-ink border-2 border-ink font-mono text-[10px] font-bold uppercase cursor-pointer hover:bg-lilac"
                >
                  COLOR: {selectedColor} <X className="w-3 h-3" />
                </button>
              )}
              {maxPriceUsd < MAX_CATALOG_PRICE_USD && (
                <button
                  type="button"
                  onClick={() => handleMaxPriceChange(MAX_CATALOG_PRICE_USD)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-paper-dim text-ink border-2 border-ink font-mono text-[10px] font-bold uppercase cursor-pointer hover:bg-lilac"
                >
                  MAX ${maxPriceUsd} <X className="w-3 h-3" />
                </button>
              )}
              {inStockOnly && (
                <button
                  type="button"
                  onClick={toggleInStock}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-paper-dim text-ink border-2 border-ink font-mono text-[10px] font-bold uppercase cursor-pointer hover:bg-lilac"
                >
                  IN STOCK <X className="w-3 h-3" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main Content: Sidebar + 3-Col Grid */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-8 items-start">
          {/* Desktop Filter Sidebar */}
          <aside className="hidden lg:block border-2 border-ink bg-paper zs-shadow-sm p-5 sticky top-24">
            {filterPanelContent}
          </aside>

          {/* Product Grid + Pagination */}
          <div className="space-y-10">
            {paginatedProducts.length === 0 ? (
              <div className="border-2 border-ink bg-paper-dim p-10 text-center space-y-4 zs-shadow-sm">
                <p className="font-display text-3xl uppercase tracking-wide text-ink">
                  NO MERCH FOUND
                </p>
                <p className="font-body text-sm text-ink-soft max-w-md mx-auto">
                  {wishlistOnly
                    ? "You haven't saved any items to your wishlist yet. Tap the heart icon on any product card to bookmark it."
                    : "No catalog items match your active filters. Try widening your price range or clearing filters."}
                </p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="inline-flex items-center justify-center px-6 py-3 bg-violet text-paper border-2 border-ink font-mono text-xs font-bold uppercase tracking-wider zs-shadow-sm hover:bg-violet-deep transition-colors cursor-pointer"
                >
                  RESET ALL FILTERS
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
                {paginatedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} showQuickAdd />
                ))}
              </div>
            )}

            {/* Pagination Bar */}
            {filteredProducts.length > 0 && (
              <nav
                aria-label="Pagination"
                className="flex items-center justify-center gap-2 pt-2"
              >
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => goToPage(safePage - 1)}
                  className="h-9 px-3.5 border-2 border-ink bg-paper font-mono text-xs font-bold uppercase text-ink hover:bg-paper-dim transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  PREV
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (page) => (
                    <button
                      key={page}
                      type="button"
                      onClick={() => goToPage(page)}
                      aria-current={page === safePage ? "page" : undefined}
                      className={cn(
                        "w-9 h-9 border-2 border-ink font-mono text-xs font-bold tabular-nums transition-colors cursor-pointer",
                        page === safePage
                          ? "bg-ink text-paper"
                          : "bg-paper text-ink hover:bg-paper-dim"
                      )}
                    >
                      {page}
                    </button>
                  )
                )}

                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => goToPage(safePage + 1)}
                  className="h-9 px-3.5 border-2 border-ink bg-paper font-mono text-xs font-bold uppercase text-ink hover:bg-paper-dim transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  NEXT
                </button>
              </nav>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Slide-Over Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Catalog filters"
        >
          <div
            className="fixed inset-0 bg-ink/60"
            onClick={() => setMobileFiltersOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[85vw] max-w-[320px] h-full bg-paper border-r-2 border-ink flex flex-col">
            <div className="bg-obsidian text-paper px-5 py-4 flex items-center justify-between border-b-2 border-ink">
              <span className="font-mono text-xs font-bold uppercase tracking-wider">
                FILTER MERCH ({filteredProducts.length})
              </span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="font-mono text-xs font-bold text-lilac cursor-pointer"
              >
                DONE [X]
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{filterPanelContent}</div>
          </div>
        </div>
      )}
    </div>
  );
}
