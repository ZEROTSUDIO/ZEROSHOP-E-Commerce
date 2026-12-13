"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingBag, Tag, X } from "lucide-react";
import { useCart, type AppliedPromo } from "@/context/CartContext";
import {
  FREE_SHIPPING_THRESHOLD_CENTS,
  formatIdr,
  formatMoney,
} from "@/lib/format";
import { calculateOrderPricing } from "@/lib/pricing";
import { ProductArtwork } from "@/components/ui/ProductArtwork";
import { QuantityStepper } from "@/components/ui/QuantityStepper";

export function CartPageClient() {
  const {
    items,
    itemCount,
    subtotalCents,
    appliedPromo,
    isHydrated,
    freeShippingUnlocked,
    freeShippingRemainingCents,
    freeShippingProgress,
    updateQuantity,
    removeItem,
    setAppliedPromo,
    showToast,
  } = useCart();

  const [promoInput, setPromoInput] = useState("");
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);

  useEffect(() => {
    if (appliedPromo) {
      setPromoInput(appliedPromo.code);
    }
  }, [appliedPromo]);

  const pricing = calculateOrderPricing({
    subtotalCents,
    shippingMethod: "standard",
    promo: appliedPromo,
  });

  const handleApplyPromo = async (e?: React.FormEvent, overrideCode?: string) => {
    if (e) e.preventDefault();
    const code = (overrideCode ?? promoInput).trim().toUpperCase();
    if (!code) {
      setPromoError("Enter a promo code first.");
      return;
    }

    setPromoLoading(true);
    setPromoError(null);

    try {
      const res = await fetch("/api/promos/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotalCents }),
      });

      const json = (await res.json()) as {
        valid: boolean;
        promo?: AppliedPromo;
        error?: string;
      };

      if (!res.ok || !json.valid || !json.promo) {
        setPromoError(json.error ?? "Invalid promo code.");
        return;
      }

      setAppliedPromo(json.promo);
      setPromoInput(json.promo.code);
      setPromoError(null);
      showToast(`PROMO ${json.promo.code} APPLIED`, false);
    } catch {
      setPromoError("Unable to validate promo code. Please try again.");
    } finally {
      setPromoLoading(false);
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoInput("");
    setPromoError(null);
  };

  if (!isHydrated) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16 font-mono text-xs uppercase text-ink-soft">
        LOADING YOUR CART...
      </div>
    );
  }

  return (
    <div className="bg-paper text-ink pb-16">
      {/* Header Strip */}
      <div className="border-b-2 border-ink bg-paper">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-7 space-y-2.5">
          <nav
            aria-label="Breadcrumb"
            className="hidden sm:flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-ink-soft"
          >
            <Link href="/" className="hover:text-violet transition-colors">
              HOME
            </Link>
            <span>/</span>
            <Link href="/shop" className="hover:text-violet transition-colors">
              SHOP
            </Link>
            <span>/</span>
            <span className="font-bold text-ink">YOUR CART</span>
          </nav>

          <h1 className="font-display text-4xl sm:text-5xl uppercase tracking-wide text-ink leading-none">
            YOUR CART ({itemCount})
          </h1>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-8">
        {items.length === 0 ? (
          <div className="max-w-xl mx-auto border-2 border-ink bg-paper-dim p-10 text-center space-y-5 zs-shadow-md my-6">
            <div className="w-14 h-14 mx-auto border-2 border-ink bg-paper flex items-center justify-center">
              <ShoppingBag className="w-6 h-6 text-ink" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-3xl uppercase tracking-wide text-ink">
                YOUR CART IS EMPTY
              </h2>
              <p className="font-body text-sm text-ink-soft">
                Add heavyweight tees, boxy hoodies, or desk gear from Drop 01 to
                start your order.
              </p>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center justify-center px-7 py-3.5 bg-violet text-paper border-2 border-ink font-mono text-xs font-bold uppercase tracking-wider zs-shadow-sm hover:bg-violet-deep transition-colors"
            >
              SHOP ALL MERCH
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-8 items-start">
            {/* ============================================================
                LEFT COLUMN: SHIPPING PROGRESS + LINE ITEMS + PROMO BAR
               ============================================================ */}
            <div className="space-y-5">
              {/* Free Shipping Progress Strip */}
              <div className="border-2 border-ink bg-paper-dim/70 px-4 py-3.5">
                <p
                  className={`font-mono text-[11px] font-bold uppercase tracking-wider mb-2 ${
                    freeShippingUnlocked ? "text-success" : "text-ink"
                  }`}
                >
                  {freeShippingUnlocked
                    ? `FREE SHIPPING UNLOCKED! (${formatMoney(subtotalCents)} / ${formatMoney(FREE_SHIPPING_THRESHOLD_CENTS)})`
                    : `ADD ${formatMoney(freeShippingRemainingCents)} MORE FOR FREE STANDARD SHIPPING`}
                </p>
                <div className="h-2 w-full border-2 border-ink bg-paper overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      freeShippingUnlocked ? "bg-success" : "bg-violet"
                    }`}
                    style={{ width: `${freeShippingProgress}%` }}
                  />
                </div>
              </div>

              {/* Line Item Cards */}
              <div className="space-y-4">
                {items.map((item) => (
                  <article
                    key={item.key}
                    className="border-2 border-ink bg-paper p-4 sm:p-5 flex gap-4 sm:gap-5 items-start"
                  >
                    <Link
                      href={`/products/${item.slug}`}
                      className="w-20 h-20 sm:w-24 sm:h-24 border-2 border-ink shrink-0 overflow-hidden block"
                    >
                      <ProductArtwork
                        category={item.category}
                        name={item.name}
                        colorHex={item.colorHex}
                        compact
                      />
                    </Link>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <Link
                          href={`/products/${item.slug}`}
                          className="font-body font-bold text-base text-ink hover:text-violet transition-colors truncate"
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

                      <p className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mt-1">
                        SIZE: {item.size} · COLOR: {item.colorName}
                      </p>

                      <div className="mt-4 flex items-center justify-between gap-3">
                        <QuantityStepper
                          value={item.quantity}
                          min={1}
                          max={item.maxStock}
                          onChange={(qty) => updateQuantity(item.key, qty)}
                          size="md"
                        />
                        <div className="text-right font-mono tabular-nums">
                          <p className="text-base font-bold text-ink">
                            {formatMoney(item.unitPriceCents * item.quantity)}
                          </p>
                          {item.quantity > 1 && (
                            <p className="text-[10px] text-ink-soft">
                              {formatMoney(item.unitPriceCents)} each
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {/* Promo Code Input + Continue Shopping Row */}
              <div className="pt-2 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <form
                    onSubmit={handleApplyPromo}
                    className="flex items-stretch gap-2.5 w-full sm:max-w-[380px]"
                  >
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => {
                        setPromoInput(e.target.value.toUpperCase());
                        if (promoError) setPromoError(null);
                      }}
                      placeholder="Promo code (e.g. ZERO10)"
                      aria-label="Promo code"
                      className={`flex-1 h-11 px-3.5 border-2 bg-paper font-mono text-xs font-bold uppercase tracking-wider text-ink placeholder:font-normal placeholder:normal-case placeholder:text-annot focus:outline-none ${
                        promoError
                          ? "border-sale"
                          : "border-ink focus:border-violet"
                      }`}
                    />
                    <button
                      type="submit"
                      disabled={promoLoading}
                      className="h-11 px-5 bg-paper text-ink border-2 border-ink font-mono text-xs font-bold uppercase tracking-wider zs-shadow-sm hover:bg-paper-dim active:translate-x-0.5 active:translate-y-0.5 transition-all cursor-pointer disabled:opacity-50 shrink-0"
                    >
                      {promoLoading ? "..." : "APPLY"}
                    </button>
                  </form>

                  <Link
                    href="/shop"
                    className="font-mono text-xs font-bold uppercase tracking-wider text-violet underline underline-offset-4 hover:text-violet-deep transition-colors shrink-0"
                  >
                    &larr; CONTINUE SHOPPING
                  </Link>
                </div>

                {/* Applied Promo Tag */}
                {appliedPromo && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-2 px-3 py-1 bg-lilac text-ink border-2 border-ink font-mono text-[11px] font-bold uppercase">
                      <Tag className="w-3.5 h-3.5" />
                      {appliedPromo.code} APPLIED
                      <button
                        type="button"
                        onClick={handleRemovePromo}
                        aria-label="Remove promo code"
                        className="hover:text-sale cursor-pointer ml-1"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                    <span className="font-body text-xs text-ink-soft">
                      {appliedPromo.description}
                    </span>
                  </div>
                )}

                {/* Promo Error or Minimum Threshold Notice */}
                {(promoError || pricing.promoIneligibleReason) && (
                  <p className="font-mono text-[11px] font-bold text-sale">
                    ⚠ {promoError ?? pricing.promoIneligibleReason}
                  </p>
                )}

                {/* Quick-click sandbox promo hints */}
                {!appliedPromo && (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5 font-mono text-[10px] uppercase text-ink-soft">
                    <span>ACTIVE CODES:</span>
                    <button
                      type="button"
                      onClick={() => handleApplyPromo(undefined, "ZERO10")}
                      className="px-2 py-0.5 border border-ink bg-paper-dim text-ink font-bold hover:bg-lilac transition-colors cursor-pointer"
                    >
                      ZERO10 (10% OFF)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyPromo(undefined, "DROP01VIP")}
                      className="px-2 py-0.5 border border-ink bg-paper-dim text-ink font-bold hover:bg-lilac transition-colors cursor-pointer"
                    >
                      DROP01VIP ($15 OFF $75+)
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* ============================================================
                RIGHT COLUMN: STICKY ORDER SUMMARY
               ============================================================ */}
            <aside className="border-2 border-ink bg-paper zs-shadow-md lg:sticky lg:top-24 overflow-hidden">
              {/* Obsidian Title Bar */}
              <div className="bg-obsidian text-paper px-5 py-3.5 border-b-2 border-ink flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
                <span>ORDER SUMMARY</span>
                <span className="text-lilac tabular-nums">
                  {itemCount} {itemCount === 1 ? "ITEM" : "ITEMS"}
                </span>
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-body text-ink-soft">Subtotal</span>
                    <span className="font-mono font-bold text-ink tabular-nums">
                      {formatMoney(pricing.subtotalCents)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="font-body text-ink-soft">
                      Shipping (Standard)
                    </span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        pricing.shippingCents === 0
                          ? "text-success"
                          : "text-ink"
                      }`}
                    >
                      {pricing.shippingCents === 0
                        ? "FREE"
                        : formatMoney(pricing.shippingCents)}
                    </span>
                  </div>

                  {pricing.discountCents > 0 && appliedPromo && (
                    <div className="flex items-center justify-between">
                      <span className="font-body text-ink-soft">
                        Discount ({appliedPromo.code})
                      </span>
                      <span className="font-mono font-bold text-sale tabular-nums">
                        -{formatMoney(pricing.discountCents)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="border-t-2 border-ink pt-4 flex items-baseline justify-between">
                  <span className="font-display text-2xl uppercase tracking-wide text-ink">
                    TOTAL
                  </span>
                  <div className="text-right font-mono tabular-nums">
                    <p className="text-xl font-bold text-ink">
                      {formatMoney(pricing.totalCents)}
                    </p>
                    <p className="text-[10px] text-ink-soft">
                      ≈ {formatIdr(pricing.midtransGrossAmountIdr)} (Midtrans)
                    </p>
                  </div>
                </div>

                <Link
                  href="/checkout"
                  className="flex items-center justify-center w-full py-3.5 px-5 bg-violet text-paper border-2 border-ink font-mono text-xs font-bold uppercase tracking-wider zs-shadow-sm hover:bg-violet-deep hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#0A090D] transition-all"
                >
                  <span className="hidden sm:inline">PROCEED TO CHECKOUT</span>
                  <span className="sm:hidden">
                    CHECKOUT — {formatMoney(pricing.totalCents)}
                  </span>
                </Link>

                <p className="font-mono text-[10px] uppercase tracking-wider text-annot text-center">
                  MIDTRANS SANDBOX · VA · QRIS · GOPAY · CARD
                </p>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
