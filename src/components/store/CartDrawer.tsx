"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";
import {
  FREE_SHIPPING_THRESHOLD_CENTS,
  formatMoney,
} from "@/lib/format";
import { ProductArtwork } from "@/components/ui/ProductArtwork";
import { QuantityStepper } from "@/components/ui/QuantityStepper";

export function CartDrawer() {
  const {
    items,
    itemCount,
    subtotalCents,
    freeShippingUnlocked,
    freeShippingRemainingCents,
    freeShippingProgress,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
  } = useCart();

  // Lock body scroll and listen for Escape key when open
  useEffect(() => {
    if (!isDrawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      {/* Dimmed backdrop */}
      <div
        className="fixed inset-0 bg-ink/60 transition-opacity"
        onClick={closeDrawer}
        aria-hidden="true"
      />

      {/* Slide-over drawer panel */}
      <aside className="relative z-10 w-full max-w-[440px] h-full bg-paper border-l-2 border-ink flex flex-col">
        {/* Obsidian Title Bar */}
        <div className="bg-obsidian text-paper px-6 py-4 flex items-center justify-between border-b-2 border-ink shrink-0">
          <h2 className="font-mono text-sm font-bold uppercase tracking-wider">
            YOUR CART ({itemCount})
          </h2>
          <button
            type="button"
            onClick={closeDrawer}
            className="font-mono text-xs font-bold uppercase tracking-wider text-lilac hover:text-paper transition-colors cursor-pointer"
          >
            CLOSE [X]
          </button>
        </div>

        {/* Free Shipping Progress Strip */}
        <div className="px-6 py-4 border-b-2 border-ink bg-paper shrink-0">
          <p
            className={`font-mono text-[11px] font-bold uppercase tracking-wider mb-2 ${
              freeShippingUnlocked ? "text-success" : "text-ink"
            }`}
          >
            {freeShippingUnlocked
              ? `FREE SHIPPING UNLOCKED! (${formatMoney(subtotalCents)} / ${formatMoney(FREE_SHIPPING_THRESHOLD_CENTS)})`
              : `ADD ${formatMoney(freeShippingRemainingCents)} MORE FOR FREE SHIPPING`}
          </p>
          <div className="h-2 w-full border-2 border-ink bg-paper-dim overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                freeShippingUnlocked ? "bg-success" : "bg-violet"
              }`}
              style={{ width: `${freeShippingProgress}%` }}
            />
          </div>
        </div>

        {/* Line Items Scroll Area */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {items.length === 0 ? (
            <div className="border-2 border-ink bg-paper-dim p-8 text-center space-y-4 zs-shadow-sm">
              <div className="w-12 h-12 mx-auto border-2 border-ink bg-paper flex items-center justify-center">
                <ShoppingBag className="w-5 h-5 text-ink" />
              </div>
              <div className="space-y-1">
                <p className="font-display text-2xl uppercase tracking-wide text-ink">
                  CART IS EMPTY
                </p>
                <p className="font-body text-sm text-ink-soft">
                  Load up on Drop 01 heavyweight tees, hoodies, and studio desk gear.
                </p>
              </div>
              <Link
                href="/shop"
                onClick={closeDrawer}
                className="inline-flex items-center justify-center w-full px-5 py-3 bg-violet text-paper border-2 border-ink font-mono text-xs font-bold uppercase tracking-wider zs-shadow-sm hover:bg-violet-deep transition-colors"
              >
                SHOP NEW DROP 01
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.key}
                className="border-2 border-ink bg-paper p-3.5 flex gap-3.5 items-start"
              >
                <Link
                  href={`/products/${item.slug}`}
                  onClick={closeDrawer}
                  className="w-20 h-20 border-2 border-ink shrink-0 overflow-hidden block"
                >
                  <ProductArtwork
                    category={item.category}
                    name={item.name}
                    colorHex={item.colorHex}
                    compact
                  />
                </Link>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/products/${item.slug}`}
                      onClick={closeDrawer}
                      className="font-body font-bold text-sm text-ink hover:text-violet transition-colors truncate"
                    >
                      {item.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeItem(item.key)}
                      className="font-body text-xs text-ink-soft underline hover:text-sale transition-colors shrink-0 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>

                  <p className="font-mono text-[10px] uppercase tracking-wider text-ink-soft mt-1">
                    SIZE: {item.size} · COLOR: {item.colorName}
                  </p>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <QuantityStepper
                      value={item.quantity}
                      min={1}
                      max={item.maxStock}
                      onChange={(qty) => updateQuantity(item.key, qty)}
                      size="sm"
                    />
                    <span className="font-mono text-sm font-bold text-ink tabular-nums">
                      {formatMoney(item.unitPriceCents * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Sticky Drawer Footer */}
        {items.length > 0 && (
          <div className="border-t-2 border-ink bg-paper px-6 py-5 space-y-3 shrink-0">
            <div className="flex items-baseline justify-between">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-ink">
                SUBTOTAL
              </span>
              <span className="font-mono text-base font-bold text-ink tabular-nums">
                {formatMoney(subtotalCents)} USD
              </span>
            </div>
            <p className="font-body text-xs text-ink-soft">
              Taxes and express shipping calculated at checkout.
            </p>

            <div className="space-y-2.5 pt-1">
              <Link
                href="/checkout"
                onClick={closeDrawer}
                className="flex items-center justify-center w-full py-3.5 px-5 bg-violet text-paper border-2 border-ink font-mono text-xs font-bold uppercase tracking-wider zs-shadow-sm hover:bg-violet-deep hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#0A090D] transition-all"
              >
                CHECKOUT — {formatMoney(subtotalCents)}
              </Link>
              <Link
                href="/cart"
                onClick={closeDrawer}
                className="flex items-center justify-center w-full py-3 px-5 bg-paper text-ink border-2 border-ink font-mono text-xs font-bold uppercase tracking-wider hover:bg-paper-dim transition-colors"
              >
                VIEW FULL CART
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
