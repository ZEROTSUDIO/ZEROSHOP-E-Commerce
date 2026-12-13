"use client";

import Link from "next/link";
import { Heart, Plus } from "lucide-react";
import type { ProductWithVariants } from "@/types/database";
import { useCart } from "@/context/CartContext";
import {
  cn,
  formatCategoryLabel,
  formatMoney,
  getDiscountPercent,
} from "@/lib/format";
import { ProductStatusBadge } from "@/components/ui/Badge";
import { ProductArtwork } from "@/components/ui/ProductArtwork";

interface ProductCardProps {
  product: ProductWithVariants;
  showQuickAdd?: boolean;
  className?: string;
}

export function ProductCard({
  product,
  showQuickAdd = false,
  className,
}: ProductCardProps) {
  const { isWishlisted, toggleWishlist, addItem } = useCart();
  const wishlisted = isWishlisted(product.slug);

  const variants = product.product_variants ?? [];
  const totalStock = variants.reduce((sum, v) => sum + v.stock_on_hand, 0);
  const isSoldOut = product.badge === "sold_out" || totalStock <= 0;
  const firstInStockVariant = variants.find((v) => v.stock_on_hand > 0) ?? variants[0];
  const primaryColorHex = firstInStockVariant?.color_hex ?? "#0A090D";
  const discountPercent = getDiscountPercent(
    product.price_cents,
    product.compare_at_cents
  );

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isSoldOut || !firstInStockVariant) return;

    addItem({
      productId: product.id,
      variantId: firstInStockVariant.id,
      slug: product.slug,
      sku: firstInStockVariant.sku,
      name: product.name,
      category: product.category,
      colorName: firstInStockVariant.color_name,
      colorHex: firstInStockVariant.color_hex,
      size: firstInStockVariant.size,
      variantLabel: firstInStockVariant.variant_label,
      unitPriceCents: product.price_cents,
      compareAtCents: product.compare_at_cents,
      maxStock: firstInStockVariant.stock_on_hand,
    });
  };

  return (
    <article
      className={cn(
        "group relative bg-paper border-2 border-ink zs-shadow-sm flex flex-col transition-all duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#0A090D]",
        className
      )}
    >
      {/* Square Image Viewport */}
      <div className="relative aspect-square border-b-2 border-ink overflow-hidden bg-img-placeholder">
        <Link
          href={`/products/${product.slug}`}
          className="block w-full h-full focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-violet"
          aria-label={`View ${product.name}`}
        >
          <ProductArtwork
            category={product.category}
            name={product.name}
            sku={product.sku}
            colorHex={primaryColorHex}
            className="transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>

        {/* Top-left Status Badge */}
        <div className="absolute top-2.5 left-2.5 z-20 pointer-events-none">
          <ProductStatusBadge
            badge={isSoldOut ? "sold_out" : product.badge}
            discountPercent={discountPercent}
          />
        </div>

        {/* Top-right Wishlist Toggle */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.slug, product.name)}
          aria-label={
            wishlisted
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name} to wishlist`
          }
          aria-pressed={wishlisted}
          className={cn(
            "absolute top-2.5 right-2.5 z-20 w-8 h-8 border-2 border-ink flex items-center justify-center transition-all cursor-pointer",
            wishlisted
              ? "bg-lilac text-ink shadow-[2px_2px_0_#0A090D]"
              : "bg-paper text-ink hover:bg-paper-dim"
          )}
        >
          <Heart
            className={cn("w-4 h-4", wishlisted && "fill-ink")}
            strokeWidth={2.2}
          />
        </button>

        {/* Optional Quick-Add Strip */}
        {showQuickAdd && !isSoldOut && firstInStockVariant && (
          <button
            type="button"
            onClick={handleQuickAdd}
            className="absolute bottom-2.5 left-2.5 right-2.5 z-20 py-2 px-3 bg-violet text-paper border-2 border-ink font-mono text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 opacity-95 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer shadow-[3px_3px_0_#0A090D] hover:bg-violet-deep"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
            QUICK ADD ({firstInStockVariant.size})
          </button>
        )}
      </div>

      {/* Info Panel */}
      <div className="p-3.5 flex flex-col gap-1 bg-paper flex-1">
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-soft">
          {formatCategoryLabel(product.category)}
        </span>

        <Link
          href={`/products/${product.slug}`}
          className="font-body font-bold text-sm text-ink hover:text-violet transition-colors truncate"
        >
          {product.name}
        </Link>

        <div className="pt-0.5 flex items-baseline gap-2 font-mono text-sm font-bold tabular-nums">
          {isSoldOut ? (
            <span className="text-annot">
              {formatMoney(product.price_cents)} · SOLD OUT
            </span>
          ) : discountPercent && product.compare_at_cents ? (
            <>
              <span className="text-sale">{formatMoney(product.price_cents)}</span>
              <span className="text-annot line-through text-xs font-normal">
                {formatMoney(product.compare_at_cents)}
              </span>
            </>
          ) : (
            <span className="text-ink">{formatMoney(product.price_cents)}</span>
          )}
        </div>
      </div>
    </article>
  );
}
