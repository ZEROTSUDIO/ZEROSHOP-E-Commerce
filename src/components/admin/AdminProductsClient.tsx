"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Plus, Search } from "lucide-react";
import type { ProductCategory, ProductWithVariants } from "@/types/database";
import {
  cn,
  formatCategoryLabel,
  formatMoney,
  getDiscountPercent,
} from "@/lib/format";
import { ProductArtwork } from "@/components/ui/ProductArtwork";

interface AdminProductsClientProps {
  products: ProductWithVariants[];
}

type CategoryFilter = "all" | ProductCategory;
type StockFilter = "all" | "in_stock" | "low_stock" | "sold_out";
type SortOption = "newest" | "price_asc" | "price_desc" | "stock_asc";

const PAGE_SIZE = 8;

const CATEGORY_TABS: Array<{ key: CategoryFilter; label: string }> = [
  { key: "all", label: "ALL" },
  { key: "tees", label: "TEES" },
  { key: "hoodies", label: "HOODIES" },
  { key: "mousepads", label: "PADS" },
  { key: "keychains", label: "KEYS" },
];

export function AdminProductsClient({ products }: AdminProductsClientProps) {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") ?? "";

  const [query, setQuery] = useState(initialQ);
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");
  const [sort, setSort] = useState<SortOption>("newest");
  const [page, setPage] = useState(1);

  const totalVariantCount = useMemo(
    () =>
      products.reduce((sum, p) => sum + (p.product_variants?.length ?? 0), 0),
    [products]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: products.length };
    for (const p of products) {
      counts[p.category] = (counts[p.category] ?? 0) + 1;
    }
    return counts;
  }, [products]);

  const enriched = useMemo(() => {
    return products.map((p) => {
      const variants = p.product_variants ?? [];
      const totalStock = variants.reduce((s, v) => s + v.stock_on_hand, 0);
      const hasLowStock = variants.some(
        (v) => v.stock_on_hand > 0 && v.stock_on_hand <= 5
      );
      return {
        ...p,
        totalStock,
        isSoldOut: totalStock === 0 || p.badge === "sold_out",
        isLowStock: totalStock > 0 && (totalStock <= 10 || hasLowStock),
        primaryColorHex: variants[0]?.color_hex ?? "#0A090D",
      };
    });
  }, [products]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = enriched.filter((p) => {
      if (category !== "all" && p.category !== category) return false;

      if (stockFilter === "in_stock" && p.isSoldOut) return false;
      if (stockFilter === "low_stock" && !p.isLowStock) return false;
      if (stockFilter === "sold_out" && !p.isSoldOut) return false;

      if (q) {
        const hay = [
          p.name,
          p.sku,
          p.slug,
          p.category,
          ...(p.tags ?? []),
          ...(p.product_variants ?? []).map((v) => v.sku),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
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
      case "stock_asc":
        sorted.sort((a, b) => a.totalStock - b.totalStock);
        break;
      case "newest":
      default:
        sorted.sort((a, b) => a.id - b.id);
        break;
    }
    return sorted;
  }, [enriched, category, stockFilter, query, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );
  const startIdx = filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(filtered.length, safePage * PAGE_SIZE);

  const renderStatusPill = (p: (typeof enriched)[number]) => {
    const discount = getDiscountPercent(p.price_cents, p.compare_at_cents);
    if (p.status === "draft") {
      return (
        <span className="inline-flex px-2.5 py-0.5 border-2 border-ink bg-paper-dim text-ink font-mono text-[10px] font-bold uppercase">
          DRAFT
        </span>
      );
    }
    if (p.status === "archived") {
      return (
        <span className="inline-flex px-2.5 py-0.5 border-2 border-ink bg-annot text-paper font-mono text-[10px] font-bold uppercase">
          ARCHIVED
        </span>
      );
    }
    if (p.isSoldOut) {
      return (
        <span className="inline-flex px-2.5 py-0.5 border-2 border-ink bg-obsidian text-paper font-mono text-[10px] font-bold uppercase">
          SOLD OUT
        </span>
      );
    }
    if (p.badge === "sale" && discount) {
      return (
        <span className="inline-flex px-2.5 py-0.5 border-2 border-ink bg-sale text-paper font-mono text-[10px] font-bold uppercase">
          SALE -{discount}%
        </span>
      );
    }
    if (p.badge === "low_stock" || p.totalStock <= 5) {
      return (
        <span className="inline-flex px-2.5 py-0.5 border-2 border-ink bg-warning text-ink font-mono text-[10px] font-bold uppercase">
          LOW STOCK
        </span>
      );
    }
    if (p.badge === "limited") {
      return (
        <span className="inline-flex px-2.5 py-0.5 border-2 border-ink bg-lilac text-ink font-mono text-[10px] font-bold uppercase">
          LIMITED
        </span>
      );
    }
    return (
      <span className="inline-flex px-2.5 py-0.5 border-2 border-ink bg-success text-paper font-mono text-[10px] font-bold uppercase">
        ACTIVE
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-4xl sm:text-5xl uppercase tracking-wide text-ink leading-none">
            PRODUCTS CATALOG
          </h1>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-ink-soft">
            {products.length} PRODUCTS · {totalVariantCount} VARIANT SKUS ·
            MANAGE PRICING, INVENTORY &amp; DROPS
          </p>
        </div>

        <Link
          href="/admin/products/new"
          className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 bg-violet text-paper border-2 border-ink font-mono text-xs font-bold uppercase tracking-wider zs-shadow-sm hover:bg-violet-deep transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          NEW PRODUCT
        </Link>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-paper border-2 border-ink zs-shadow-sm p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Input */}
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search name or SKU..."
              aria-label="Search products"
              className="w-full h-9 pl-8 pr-3 border-2 border-ink bg-paper font-body text-xs text-ink placeholder:text-annot focus:outline-none focus:border-violet"
            />
          </div>

          {/* Category Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORY_TABS.map((tab) => {
              const active = category === tab.key;
              const count = categoryCounts[tab.key] ?? 0;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setCategory(tab.key);
                    setPage(1);
                  }}
                  className={cn(
                    "h-9 px-3 border-2 border-ink font-mono text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer",
                    active
                      ? "bg-obsidian text-paper"
                      : "bg-paper text-ink hover:bg-paper-dim"
                  )}
                >
                  {tab.label} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Dropdown Filters */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <select
              aria-label="Filter by stock status"
              value={stockFilter}
              onChange={(e) => {
                setStockFilter(e.target.value as StockFilter);
                setPage(1);
              }}
              className="h-9 pl-3 pr-8 border-2 border-ink bg-paper font-mono text-[11px] font-bold uppercase text-ink appearance-none cursor-pointer focus:outline-none focus:border-violet"
            >
              <option value="all">STOCK: ALL</option>
              <option value="in_stock">STOCK: IN STOCK</option>
              <option value="low_stock">STOCK: LOW</option>
              <option value="sold_out">STOCK: SOLD OUT</option>
            </select>
            <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-xs font-bold">
              ▾
            </span>
          </div>

          <div className="relative">
            <select
              aria-label="Sort products"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortOption)}
              className="h-9 pl-3 pr-8 border-2 border-ink bg-paper font-mono text-[11px] font-bold uppercase text-ink appearance-none cursor-pointer focus:outline-none focus:border-violet"
            >
              <option value="newest">SORT: DEFAULT</option>
              <option value="price_asc">SORT: PRICE LOW</option>
              <option value="price_desc">SORT: PRICE HIGH</option>
              <option value="stock_asc">SORT: LOWEST STOCK</option>
            </select>
            <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-xs font-bold">
              ▾
            </span>
          </div>
        </div>
      </div>

      {/* Products Table Card */}
      <div className="bg-paper border-2 border-ink zs-shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-obsidian text-paper border-b-2 border-ink font-mono text-[11px] font-bold uppercase tracking-wider">
                <th className="px-5 py-3.5">PRODUCT</th>
                <th className="px-4 py-3.5">SKU</th>
                <th className="px-4 py-3.5">CATEGORY</th>
                <th className="px-4 py-3.5">PRICE</th>
                <th className="px-4 py-3.5">STOCK</th>
                <th className="px-4 py-3.5">STATUS</th>
                <th className="px-5 py-3.5 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/20 text-sm">
              {pageItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-12 text-center font-mono text-xs text-ink-soft"
                  >
                    NO PRODUCTS MATCH YOUR ACTIVE FILTERS.
                  </td>
                </tr>
              ) : (
                pageItems.map((p) => {
                  const hasSale =
                    p.compare_at_cents && p.compare_at_cents > p.price_cents;
                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-paper-dim/60 transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3.5 min-w-[200px]">
                          <div className="w-11 h-11 border-2 border-ink shrink-0 overflow-hidden">
                            <ProductArtwork
                              category={p.category}
                              name={p.name}
                              colorHex={p.primaryColorHex}
                              compact
                            />
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/admin/products/${p.id}`}
                              className={cn(
                                "font-body font-bold hover:text-violet transition-colors block truncate",
                                p.isSoldOut ? "text-ink-soft" : "text-ink"
                              )}
                            >
                              {p.name}
                            </Link>
                            <span className="font-mono text-[10px] text-annot">
                              {p.product_variants?.length ?? 0}{" "}
                              {(p.product_variants?.length ?? 0) === 1
                                ? "variant"
                                : "variants"}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 font-mono text-xs text-ink-soft whitespace-nowrap">
                        {p.sku}
                      </td>

                      <td className="px-4 py-3.5 font-mono text-xs font-bold uppercase text-ink whitespace-nowrap">
                        {formatCategoryLabel(p.category)}
                      </td>

                      <td className="px-4 py-3.5 font-mono text-xs font-bold tabular-nums whitespace-nowrap">
                        {hasSale ? (
                          <span className="text-sale">
                            {formatMoney(p.price_cents)}{" "}
                            <span className="text-annot font-normal">
                              ({formatMoney(p.compare_at_cents!)})
                            </span>
                          </span>
                        ) : (
                          <span
                            className={
                              p.isSoldOut ? "text-annot" : "text-ink"
                            }
                          >
                            {formatMoney(p.price_cents)}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 font-mono text-xs font-bold tabular-nums whitespace-nowrap">
                        {p.totalStock === 0 ? (
                          <span className="text-sale">0 left</span>
                        ) : p.totalStock <= 10 ? (
                          <span className="text-warning">
                            {p.totalStock} left
                          </span>
                        ) : (
                          <span className="text-success">
                            {p.totalStock} in stock
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {renderStatusPill(p)}
                      </td>

                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <Link
                          href={`/admin/products/${p.id}`}
                          className="inline-flex items-center px-3.5 py-1.5 bg-paper text-ink border-2 border-ink font-mono text-[11px] font-bold uppercase tracking-wider hover:bg-lilac transition-colors"
                        >
                          EDIT
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Pagination */}
        <div className="px-5 py-4 border-t-2 border-ink bg-paper flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink-soft tabular-nums">
            SHOWING {startIdx}–{endIdx} OF {filtered.length} PRODUCTS
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage(safePage - 1)}
              className="h-8 px-3 border-2 border-ink bg-paper font-mono text-[11px] font-bold uppercase text-ink hover:bg-paper-dim cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              PREV
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPage(num)}
                className={cn(
                  "w-8 h-8 border-2 border-ink font-mono text-[11px] font-bold tabular-nums cursor-pointer",
                  num === safePage
                    ? "bg-obsidian text-paper"
                    : "bg-paper text-ink hover:bg-paper-dim"
                )}
              >
                {num}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage(safePage + 1)}
              className="h-8 px-3 border-2 border-ink bg-paper font-mono text-[11px] font-bold uppercase text-ink hover:bg-paper-dim cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              NEXT
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
