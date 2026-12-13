"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Heart, Minus, Plus, X } from "lucide-react";
import type { Drop, ProductWithVariants } from "@/types/database";
import { useCart } from "@/context/CartContext";
import {
  cn,
  formatCategoryLabel,
  formatMoney,
  getDiscountPercent,
} from "@/lib/format";
import { ProductStatusBadge } from "@/components/ui/Badge";
import { ProductArtwork } from "@/components/ui/ProductArtwork";
import { QuantityStepper } from "@/components/ui/QuantityStepper";

interface ProductDetailClientProps {
  product: ProductWithVariants;
  drop: Drop | null;
}

const GALLERY_VIEWS = [
  { id: "front", label: "STUDIO FRONT", tag: "VIEW // 01" },
  { id: "detail", label: "FABRIC & PRINT", tag: "VIEW // 02" },
  { id: "spec", label: "TECH SPEC", tag: "VIEW // 03" },
  { id: "pack", label: "ARCHIVE PACK", tag: "VIEW // 04" },
] as const;

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL"];

export function ProductDetailClient({
  product,
  drop,
}: ProductDetailClientProps) {
  const { addItem, isWishlisted, toggleWishlist } = useCart();
  const wishlisted = isWishlisted(product.slug);

  const variants = useMemo(() => {
    const raw = product.product_variants ?? [];
    return [...raw].sort((a, b) => {
      const ia = SIZE_ORDER.indexOf(a.size.toUpperCase());
      const ib = SIZE_ORDER.indexOf(b.size.toUpperCase());
      if (ia !== -1 && ib !== -1) return ia - ib;
      return a.id - b.id;
    });
  }, [product.product_variants]);

  // Distinct colorways from product variants
  const colorways = useMemo(() => {
    const seen = new Map<string, { name: string; hex: string }>();
    for (const v of variants) {
      if (!seen.has(v.color_name)) {
        seen.set(v.color_name, { name: v.color_name, hex: v.color_hex });
      }
    }
    return Array.from(seen.values());
  }, [variants]);

  const initialVariant =
    variants.find((v) => v.stock_on_hand > 0) ?? variants[0] ?? null;

  const [selectedColor, setSelectedColor] = useState<string>(
    initialVariant?.color_name ?? colorways[0]?.name ?? ""
  );
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(
    initialVariant?.id ?? null
  );
  const [activeGalleryIdx, setActiveGalleryIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [openAccordion, setOpenAccordion] = useState<string | null>("details");
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  const variantsForColor = useMemo(
    () => variants.filter((v) => v.color_name === selectedColor),
    [variants, selectedColor]
  );

  const selectedVariant =
    variantsForColor.find((v) => v.id === selectedVariantId) ??
    variantsForColor.find((v) => v.stock_on_hand > 0) ??
    variantsForColor[0] ??
    initialVariant;

  const totalStock = variants.reduce((sum, v) => sum + v.stock_on_hand, 0);
  const variantStock = selectedVariant?.stock_on_hand ?? 0;
  const isSoldOut = product.badge === "sold_out" || totalStock <= 0 || variantStock <= 0;

  const discountPercent = getDiscountPercent(
    product.price_cents,
    product.compare_at_cents
  );

  const handleColorSelect = (colorName: string) => {
    setSelectedColor(colorName);
    const matching = variants.filter((v) => v.color_name === colorName);
    const sameSize = selectedVariant
      ? matching.find(
          (v) => v.size === selectedVariant.size && v.stock_on_hand > 0
        )
      : undefined;
    const next = sameSize ?? matching.find((v) => v.stock_on_hand > 0) ?? matching[0];
    if (next) {
      setSelectedVariantId(next.id);
      setQuantity(1);
    }
  };

  const handleSizeSelect = (variantId: number, stock: number) => {
    if (stock <= 0) return;
    setSelectedVariantId(variantId);
    setQuantity((prev) => Math.min(prev, stock));
  };

  const handleAddToCart = () => {
    if (isSoldOut || !selectedVariant) return;
    addItem(
      {
        productId: product.id,
        variantId: selectedVariant.id,
        slug: product.slug,
        sku: selectedVariant.sku,
        name: product.name,
        category: product.category,
        colorName: selectedVariant.color_name,
        colorHex: selectedVariant.color_hex,
        size: selectedVariant.size,
        variantLabel: selectedVariant.variant_label,
        unitPriceCents: product.price_cents,
        compareAtCents: product.compare_at_cents,
        maxStock: selectedVariant.stock_on_hand,
      },
      quantity,
      { openDrawer: true }
    );
  };

  const activeColorHex = selectedVariant?.color_hex ?? "#0A090D";
  const activeView = GALLERY_VIEWS[activeGalleryIdx];
  const dropTag = drop
    ? drop.name.split("//")[0].trim()
    : "DROP 01";

  const isApparel = product.category === "tees" || product.category === "hoodies";

  return (
    <>
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-6 pb-12">
        {/* Desktop Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="hidden md:flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-6"
        >
          <Link href="/" className="hover:text-violet transition-colors">
            HOME
          </Link>
          <span>/</span>
          <Link
            href={`/shop?category=${product.category}`}
            className="hover:text-violet transition-colors"
          >
            {formatCategoryLabel(product.category)}
          </Link>
          <span>/</span>
          <span className="font-bold text-ink">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* ==============================================================
              LEFT: IMAGE GALLERY + THUMBNAILS
             ============================================================== */}
          <div className="lg:col-span-6 space-y-4">
            {/* Main Viewport */}
            <div className="relative aspect-square border-2 border-ink bg-img-placeholder zs-shadow-md overflow-hidden">
              {/* Top-left Status Badge */}
              <div className="absolute top-3.5 left-3.5 z-20 pointer-events-none">
                <ProductStatusBadge
                  badge={isSoldOut ? "sold_out" : product.badge}
                  discountPercent={discountPercent}
                />
              </div>

              {/* Mobile Top-Right Wishlist Button */}
              <button
                type="button"
                onClick={() => toggleWishlist(product.slug, product.name)}
                aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
                className={cn(
                  "md:hidden absolute top-3.5 right-3.5 z-20 w-10 h-10 border-2 border-ink flex items-center justify-center shadow-[3px_3px_0_#0A090D] cursor-pointer",
                  wishlisted ? "bg-lilac text-ink" : "bg-paper text-ink"
                )}
              >
                <Heart
                  className={cn("w-4 h-4", wishlisted && "fill-ink")}
                  strokeWidth={2.2}
                />
              </button>

              {/* View angle watermark label */}
              <span className="absolute top-3.5 right-3.5 hidden md:inline-block z-20 bg-paper/90 text-ink border border-ink px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider">
                {activeView.tag} · {activeView.label}
              </span>

              <div
                className={cn(
                  "w-full h-full transition-transform duration-300",
                  activeGalleryIdx === 1 && "scale-110",
                  activeGalleryIdx === 2 && "scale-95 -rotate-3",
                  activeGalleryIdx === 3 && "scale-100 rotate-2"
                )}
              >
                <ProductArtwork
                  category={product.category}
                  name={product.name}
                  sku={selectedVariant?.sku ?? product.sku}
                  colorHex={activeColorHex}
                />
              </div>

              {/* Mobile Carousel Dots */}
              <div className="md:hidden absolute bottom-3.5 inset-x-0 z-20 flex items-center justify-center gap-2">
                {GALLERY_VIEWS.map((view, idx) => (
                  <button
                    key={view.id}
                    type="button"
                    aria-label={`Show ${view.label}`}
                    onClick={() => setActiveGalleryIdx(idx)}
                    className={cn(
                      "h-2.5 border-2 border-ink transition-all cursor-pointer",
                      idx === activeGalleryIdx
                        ? "w-6 bg-violet"
                        : "w-2.5 bg-paper"
                    )}
                  />
                ))}
              </div>
            </div>

            {/* Desktop 4-Thumbnails Strip */}
            <div className="hidden md:grid grid-cols-4 gap-3.5">
              {GALLERY_VIEWS.map((view, idx) => {
                const active = idx === activeGalleryIdx;
                return (
                  <button
                    key={view.id}
                    type="button"
                    onClick={() => setActiveGalleryIdx(idx)}
                    className={cn(
                      "relative aspect-square border-2 overflow-hidden bg-img-placeholder transition-all cursor-pointer",
                      active
                        ? "border-violet shadow-[4px_4px_0_#7C3AED] -translate-x-0.5 -translate-y-0.5"
                        : "border-ink hover:border-violet"
                    )}
                  >
                    <ProductArtwork
                      category={product.category}
                      name={view.label}
                      colorHex={activeColorHex}
                      compact
                    />
                    <span className="absolute bottom-1 inset-x-1 bg-paper/90 border border-ink/40 text-ink font-mono text-[9px] font-bold uppercase text-center truncate px-1">
                      {view.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ==============================================================
              RIGHT: PRODUCT DOSSIER & PURCHASE CONTROLS
             ============================================================== */}
          <div className="lg:col-span-6 space-y-6">
            {/* Category + Rating Meta */}
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs uppercase tracking-wider">
              <span className="text-ink-soft font-bold">
                {formatCategoryLabel(product.category)} // {dropTag}
              </span>
              <span className="font-bold text-ink">
                ★ {Number(product.rating).toFixed(1)} ({product.reviews_count}{" "}
                REVIEWS)
              </span>
            </div>

            {/* Title */}
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] uppercase tracking-wide text-ink leading-[0.95]">
              {product.name}
            </h1>

            {/* Price Row */}
            <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
              {discountPercent && product.compare_at_cents ? (
                <>
                  <span className="text-2xl sm:text-3xl font-bold text-sale">
                    {formatMoney(product.price_cents)}
                  </span>
                  <span className="text-lg text-annot line-through">
                    {formatMoney(product.compare_at_cents)}
                  </span>
                  <ProductStatusBadge
                    badge="sale"
                    discountPercent={discountPercent}
                  />
                </>
              ) : (
                <span className="text-2xl sm:text-3xl font-bold text-ink">
                  {formatMoney(product.price_cents)}
                </span>
              )}
            </div>

            {/* Description */}
            <p className="font-body text-sm sm:text-base text-ink-soft leading-relaxed">
              {product.description}
            </p>

            {/* Color Swatches */}
            {colorways.length > 0 && (
              <div className="space-y-2.5">
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-ink">
                  COLOR:{" "}
                  <span className="text-ink-soft">{selectedColor}</span>
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  {colorways.map((color) => {
                    const active = color.name === selectedColor;
                    return (
                      <button
                        key={color.name}
                        type="button"
                        onClick={() => handleColorSelect(color.name)}
                        title={color.name}
                        aria-label={`Select color ${color.name}`}
                        aria-pressed={active}
                        className={cn(
                          "w-8 h-8 border-2 border-ink transition-transform cursor-pointer",
                          active
                            ? "ring-2 ring-violet ring-offset-2 scale-105"
                            : "hover:scale-105"
                        )}
                        style={{ backgroundColor: color.hex }}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {/* Size / Variant Selector */}
            {variantsForColor.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-xs font-bold uppercase tracking-wider text-ink">
                    {isApparel ? "SIZE" : "VARIANT"}:{" "}
                    <span className="text-ink-soft">
                      {selectedVariant?.size ?? "—"}
                    </span>
                  </p>
                  {isApparel && (
                    <button
                      type="button"
                      onClick={() => setSizeGuideOpen(true)}
                      className="font-mono text-[11px] font-bold uppercase tracking-wider text-violet underline underline-offset-4 hover:text-violet-deep cursor-pointer"
                    >
                      SIZE GUIDE
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-2.5">
                  {variantsForColor.map((v) => {
                    const selected = selectedVariant?.id === v.id;
                    const oos = v.stock_on_hand <= 0;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        disabled={oos}
                        onClick={() => handleSizeSelect(v.id, v.stock_on_hand)}
                        className={cn(
                          "relative min-w-12 h-11 px-3.5 border-2 font-mono text-xs font-bold uppercase transition-all",
                          oos
                            ? "border-annot text-annot bg-paper-dim/50 cursor-not-allowed overflow-hidden"
                            : selected
                            ? "border-ink bg-ink text-paper shadow-[3px_3px_0_#7C3AED] cursor-pointer"
                            : "border-ink bg-paper text-ink hover:bg-paper-dim cursor-pointer"
                        )}
                      >
                        {v.size}
                        {oos && (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0"
                            style={{
                              backgroundImage:
                                "linear-gradient(to top left, transparent calc(50% - 1px), #8C849B 50%, transparent calc(50% + 1px))",
                            }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Live Stock Status Telemetry */}
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider">
              {isSoldOut ? (
                <>
                  <span className="w-2.5 h-2.5 rounded-full bg-sale inline-block" />
                  <span className="text-sale">
                    SOLD OUT · ARCHIVED FOR THIS DROP
                  </span>
                </>
              ) : variantStock <= 5 ? (
                <>
                  <span className="w-2.5 h-2.5 rounded-full bg-warning border border-ink inline-block" />
                  <span className="text-ink">
                    LOW STOCK · ONLY {variantStock} LEFT — SHIPS IN 24 HOURS
                  </span>
                </>
              ) : (
                <>
                  <span className="w-2.5 h-2.5 rounded-full bg-success inline-block" />
                  <span className="text-success">
                    IN STOCK ({variantStock} AVAILABLE) · SHIPS IN 24 HOURS
                  </span>
                </>
              )}
            </div>

            {/* Desktop Qty + Add to Cart + Wishlist Row */}
            <div className="hidden md:flex items-stretch gap-3 pt-1">
              <QuantityStepper
                value={quantity}
                min={1}
                max={Math.max(1, variantStock)}
                onChange={setQuantity}
                size="md"
                disabled={isSoldOut}
                className="h-12"
              />

              <button
                type="button"
                disabled={isSoldOut}
                onClick={handleAddToCart}
                className="flex-1 h-12 px-6 bg-violet text-paper border-2 border-ink font-mono text-xs font-bold uppercase tracking-wider zs-shadow-sm hover:bg-violet-deep hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#0A090D] active:translate-x-0.5 active:translate-y-0.5 transition-all cursor-pointer disabled:opacity-50 disabled:bg-img-placeholder disabled:text-ink-soft disabled:shadow-none disabled:cursor-not-allowed"
              >
                {isSoldOut
                  ? "SOLD OUT"
                  : `ADD TO CART — ${formatMoney(product.price_cents * quantity)}`}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.slug, product.name)}
                aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
                aria-pressed={wishlisted}
                className={cn(
                  "w-12 h-12 border-2 border-ink flex items-center justify-center transition-all cursor-pointer shrink-0",
                  wishlisted
                    ? "bg-lilac text-ink shadow-[3px_3px_0_#0A090D]"
                    : "bg-paper text-ink hover:bg-paper-dim"
                )}
              >
                <Heart
                  className={cn("w-5 h-5", wishlisted && "fill-ink")}
                  strokeWidth={2.2}
                />
              </button>
            </div>

            {/* Accordions: Product Details / Shipping / Returns */}
            <div className="border-t-2 border-ink divide-y-2 divide-ink pt-1">
              {/* 01 Product Details */}
              <div>
                <button
                  type="button"
                  onClick={() =>
                    setOpenAccordion(
                      openAccordion === "details" ? null : "details"
                    )
                  }
                  aria-expanded={openAccordion === "details"}
                  className="w-full py-4 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider text-ink cursor-pointer"
                >
                  <span>PRODUCT DETAILS</span>
                  {openAccordion === "details" ? (
                    <Minus className="w-4 h-4" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                </button>
                {openAccordion === "details" && (
                  <div className="pb-5 space-y-2.5 font-body text-sm text-ink-soft leading-relaxed">
                    {product.details && product.details.length > 0 ? (
                      <ul className="list-disc pl-5 space-y-1">
                        {product.details.map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                      </ul>
                    ) : (
                      <p>{product.description}</p>
                    )}
                    <p className="font-mono text-[11px] uppercase text-annot pt-1">
                      SKU: {selectedVariant?.sku ?? product.sku}
                    </p>
                  </div>
                )}
              </div>

              {/* 02 Shipping & Delivery */}
              <div>
                <button
                  type="button"
                  onClick={() =>
                    setOpenAccordion(
                      openAccordion === "shipping" ? null : "shipping"
                    )
                  }
                  aria-expanded={openAccordion === "shipping"}
                  className="w-full py-4 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider text-ink cursor-pointer"
                >
                  <span>SHIPPING &amp; DELIVERY</span>
                  {openAccordion === "shipping" ? (
                    <Minus className="w-4 h-4" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                </button>
                {openAccordion === "shipping" && (
                  <div className="pb-5 space-y-2 font-body text-sm text-ink-soft leading-relaxed">
                    <p>
                      Orders dispatch within 24 business hours from our studio
                      warehouse with live courier tracking.
                    </p>
                    <ul className="list-disc pl-5 space-y-1">
                      <li>
                        <strong className="text-ink">Standard Shipping:</strong>{" "}
                        $5.00 (Free on orders over $50.00) · 3–5 business days.
                      </li>
                      <li>
                        <strong className="text-ink">Express Shipping:</strong>{" "}
                        $15.00 · 1–2 business days priority air.
                      </li>
                    </ul>
                  </div>
                )}
              </div>

              {/* 03 30-Day Returns */}
              <div className="border-b-2 border-ink">
                <button
                  type="button"
                  onClick={() =>
                    setOpenAccordion(
                      openAccordion === "returns" ? null : "returns"
                    )
                  }
                  aria-expanded={openAccordion === "returns"}
                  className="w-full py-4 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider text-ink cursor-pointer"
                >
                  <span>30-DAY RETURNS</span>
                  {openAccordion === "returns" ? (
                    <Minus className="w-4 h-4" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                </button>
                {openAccordion === "returns" && (
                  <div className="pb-5 font-body text-sm text-ink-soft leading-relaxed">
                    Unworn, unwashed merch in original studio packaging can be
                    returned or exchanged within 30 days of delivery — zero
                    restocking fees.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ==================================================================
          MOBILE STICKY ADD-TO-CART BAR
         ================================================================== */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-paper border-t-2 border-ink px-4 py-3 flex items-center justify-between gap-4 shadow-[0_-4px_0_rgba(10,9,13,0.08)]">
        <div className="min-w-0">
          <p
            className={cn(
              "font-mono text-lg font-bold tabular-nums leading-tight",
              discountPercent ? "text-sale" : "text-ink"
            )}
          >
            {formatMoney(product.price_cents)}
          </p>
          <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-soft truncate">
            {isApparel ? "SIZE" : "VAR"}: {selectedVariant?.size ?? "—"} ·{" "}
            {isSoldOut ? "SOLD OUT" : "IN STOCK"}
          </p>
        </div>

        <button
          type="button"
          disabled={isSoldOut}
          onClick={handleAddToCart}
          className="flex-1 max-w-[220px] h-11 px-4 bg-violet text-paper border-2 border-ink font-mono text-xs font-bold uppercase tracking-wider zs-shadow-sm active:translate-x-0.5 active:translate-y-0.5 cursor-pointer disabled:opacity-50 disabled:bg-img-placeholder disabled:text-ink-soft disabled:shadow-none"
        >
          {isSoldOut ? "SOLD OUT" : "ADD TO CART"}
        </button>
      </div>

      {/* ==================================================================
          SIZE GUIDE MODAL
         ================================================================== */}
      {sizeGuideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Size Guide"
        >
          <div
            className="fixed inset-0 bg-ink/60"
            onClick={() => setSizeGuideOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-lg bg-paper border-2 border-ink zs-shadow-lg overflow-hidden">
            <div className="bg-obsidian text-paper px-5 py-3.5 border-b-2 border-ink flex items-center justify-between font-mono text-xs font-bold uppercase">
              <span>ZEROSHOP // BOXY STUDIO FIT GUIDE</span>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                className="text-lilac hover:text-paper cursor-pointer"
                aria-label="Close size guide"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="font-body text-xs text-ink-soft">
                All measurements are in centimeters (cm) taken flat. ZeroShop
                apparel uses a relaxed boxy drop-shoulder silhouette.
              </p>
              <div className="overflow-x-auto border-2 border-ink">
                <table className="w-full text-left font-mono text-xs">
                  <thead className="bg-paper-dim border-b-2 border-ink">
                    <tr>
                      <th className="px-3 py-2 font-bold">SIZE</th>
                      <th className="px-3 py-2 font-bold">CHEST</th>
                      <th className="px-3 py-2 font-bold">LENGTH</th>
                      <th className="px-3 py-2 font-bold">SHOULDER</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink/20 tabular-nums">
                    {[
                      ["XS", "52", "66", "50"],
                      ["S", "55", "69", "52"],
                      ["M", "58", "72", "54"],
                      ["L", "61", "75", "56"],
                      ["XL", "64", "78", "58"],
                      ["XXL", "68", "81", "60"],
                    ].map(([sz, ch, len, sh]) => (
                      <tr key={sz}>
                        <td className="px-3 py-2 font-bold text-ink">{sz}</td>
                        <td className="px-3 py-2 text-ink-soft">{ch} cm</td>
                        <td className="px-3 py-2 text-ink-soft">{len} cm</td>
                        <td className="px-3 py-2 text-ink-soft">{sh} cm</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
