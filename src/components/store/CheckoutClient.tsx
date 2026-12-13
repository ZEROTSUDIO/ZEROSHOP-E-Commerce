"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, CreditCard, Lock, ShieldCheck, ShoppingBag } from "lucide-react";
import type { ShippingMethod } from "@/types/database";
import { useCart } from "@/context/CartContext";
import {
  EXPRESS_SHIPPING_CENTS,
  FREE_SHIPPING_THRESHOLD_CENTS,
  STANDARD_SHIPPING_CENTS,
  formatIdr,
  formatMoney,
} from "@/lib/format";
import { calculateOrderPricing } from "@/lib/pricing";
import { loadMidtransSnapScript } from "@/lib/midtrans-client";
import { ProductArtwork } from "@/components/ui/ProductArtwork";
import { Badge } from "@/components/ui/Badge";

interface CheckoutClientProps {
  midtransClientKey: string;
  midtransSnapUrl: string;
  isProduction: boolean;
}

export function CheckoutClient({
  midtransClientKey,
  midtransSnapUrl,
  isProduction,
}: CheckoutClientProps) {
  const router = useRouter();
  const { items, itemCount, subtotalCents, appliedPromo, isHydrated, clearCart } =
    useCart();

  // Form state
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subscribeNewsletter, setSubscribeNewsletter] = useState(true);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [line1, setLine1] = useState("");
  const [city, setCity] = useState("");
  const [stateRegion, setStateRegion] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [country, setCountry] = useState("Indonesia");
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>("standard");

  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Preload Midtrans Snap.js when checkout mounts
  useEffect(() => {
    if (!midtransClientKey) return;
    loadMidtransSnapScript(midtransSnapUrl, midtransClientKey).catch(() => {
      // Will retry or fall back to redirect_url on submit
    });
  }, [midtransSnapUrl, midtransClientKey]);

  const pricing = calculateOrderPricing({
    subtotalCents,
    shippingMethod,
    promo: appliedPromo,
  });

  const standardIsFree =
    subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS ||
    (pricing.promoEligible && appliedPromo?.discountType === "free_shipping");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0 || submitting) return;

    setSubmitting(true);
    setErrorMessage(null);
    setStatusMessage("Creating order & Midtrans Snap session...");

    try {
      const res = await fetch("/api/checkout/midtrans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          firstName,
          lastName,
          phone,
          subscribeNewsletter,
          shippingAddress: {
            line1,
            city,
            state: stateRegion,
            postal_code: postalCode,
            country,
          },
          shippingMethod,
          promoCode: appliedPromo?.code ?? null,
          items: items.map((item) => ({
            productId: item.productId,
            variantId: item.variantId,
            quantity: item.quantity,
          })),
        }),
      });

      const data = (await res.json()) as {
        orderCode?: string;
        orderSlug?: string;
        snapToken?: string;
        redirectUrl?: string;
        error?: string;
      };

      if (!res.ok || !data.snapToken || !data.orderSlug) {
        throw new Error(data.error ?? "Failed to start Midtrans checkout.");
      }

      const targetOrderUrl = `/orders/${data.orderSlug}`;

      // Load Snap.js and launch modal
      try {
        await loadMidtransSnapScript(midtransSnapUrl, midtransClientKey);
      } catch {
        // Fallback: redirect to Midtrans hosted Snap page if popup script failed
        if (data.redirectUrl) {
          clearCart();
          window.location.href = data.redirectUrl;
          return;
        }
        throw new Error("Midtrans Snap script failed to load.");
      }

      if (!window.snap) {
        if (data.redirectUrl) {
          clearCart();
          window.location.href = data.redirectUrl;
          return;
        }
        throw new Error("Midtrans Snap popup is unavailable.");
      }

      setStatusMessage("Waiting for Midtrans payment completion...");

      const syncAndNavigate = async (shouldClearCart: boolean) => {
        setStatusMessage("Confirming payment status...");
        try {
          await fetch(`/api/orders/${encodeURIComponent(data.orderSlug!)}/sync`, {
            method: "POST",
          });
        } catch {
          // Order status page can sync again
        }
        if (shouldClearCart) {
          clearCart();
        }
        router.push(targetOrderUrl);
      };

      window.snap.pay(data.snapToken, {
        onSuccess: () => {
          void syncAndNavigate(true);
        },
        onPending: () => {
          void syncAndNavigate(true);
        },
        onError: () => {
          setSubmitting(false);
          setStatusMessage(null);
          setErrorMessage(
            "Payment failed in Midtrans Sandbox. You can retry from your order page or try again."
          );
        },
        onClose: () => {
          // Order is already persisted as pending_payment — send user to order page where they can resume payment
          void syncAndNavigate(true);
        },
      });
    } catch (err) {
      setSubmitting(false);
      setStatusMessage(null);
      setErrorMessage(
        err instanceof Error ? err.message : "Something went wrong during checkout."
      );
    }
  };

  if (!isHydrated) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16 font-mono text-xs uppercase text-ink-soft">
        LOADING SECURE CHECKOUT...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16">
        <div className="max-w-lg mx-auto border-2 border-ink bg-paper-dim p-10 text-center space-y-5 zs-shadow-md">
          <div className="w-12 h-12 mx-auto border-2 border-ink bg-paper flex items-center justify-center">
            <ShoppingBag className="w-5 h-5 text-ink" />
          </div>
          <h1 className="font-display text-3xl uppercase tracking-wide text-ink">
            NOTHING TO CHECK OUT
          </h1>
          <p className="font-body text-sm text-ink-soft">
            Add at least one item to your cart before proceeding to checkout.
          </p>
          <Link
            href="/shop"
            className="inline-flex items-center justify-center px-6 py-3 bg-violet text-paper border-2 border-ink font-mono text-xs font-bold uppercase tracking-wider zs-shadow-sm hover:bg-violet-deep transition-colors"
          >
            BROWSE MERCH
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-paper text-ink pb-16">
      {/* Secure Checkout Strip */}
      <div className="border-b-2 border-ink bg-paper-dim">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="font-display text-2xl sm:text-3xl uppercase tracking-wide text-ink leading-none">
              CHECKOUT
            </h1>
            <Badge tone="lilac">
              {isProduction ? "MIDTRANS LIVE" : "MIDTRANS SANDBOX"}
            </Badge>
          </div>
          <span className="inline-flex items-center gap-2 px-3 py-1.5 border-2 border-ink bg-paper font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
            <Lock className="w-3.5 h-3.5 text-violet" />
            SECURE CHECKOUT
          </span>
        </div>
      </div>

      {/* Main 2-Column Checkout Form */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-8">
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8 items-start"
        >
          {/* ==============================================================
              LEFT: 01 CONTACT / 02 ADDRESS / 03 SHIPPING / 04 MIDTRANS
             ============================================================== */}
          <div className="space-y-6">
            {/* 01 / CONTACT */}
            <section className="border-2 border-ink bg-paper zs-shadow-sm overflow-hidden">
              <div className="bg-obsidian text-paper px-5 py-3 border-b-2 border-ink font-mono text-xs font-bold uppercase tracking-wider">
                01 / CONTACT
              </div>
              <div className="p-5 sm:p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="checkout-email"
                      className="block font-mono text-[11px] font-bold uppercase tracking-wider text-ink"
                    >
                      EMAIL ADDRESS *
                    </label>
                    <input
                      id="checkout-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alex@zeroshop.studio"
                      className="w-full h-11 px-3.5 border-2 border-ink bg-paper font-body text-sm text-ink placeholder:text-annot focus:outline-none focus:border-violet"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="checkout-phone"
                      className="block font-mono text-[11px] font-bold uppercase tracking-wider text-ink"
                    >
                      PHONE NUMBER (FOR COURIER / E-WALLET)
                    </label>
                    <input
                      id="checkout-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+62 812 3456 7890"
                      className="w-full h-11 px-3.5 border-2 border-ink bg-paper font-body text-sm text-ink placeholder:text-annot focus:outline-none focus:border-violet"
                    />
                  </div>
                </div>

                <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={subscribeNewsletter}
                    onClick={() => setSubscribeNewsletter((v) => !v)}
                    className={`w-4 h-4 border-2 border-ink flex items-center justify-center cursor-pointer ${
                      subscribeNewsletter ? "bg-violet text-paper" : "bg-paper"
                    }`}
                  >
                    {subscribeNewsletter && (
                      <Check className="w-3 h-3" strokeWidth={3} />
                    )}
                  </button>
                  <span className="font-body text-xs sm:text-sm font-medium text-ink">
                    Email me about drop restocks &amp; order tracking
                  </span>
                </label>
              </div>
            </section>

            {/* 02 / SHIPPING ADDRESS */}
            <section className="border-2 border-ink bg-paper zs-shadow-sm overflow-hidden">
              <div className="bg-obsidian text-paper px-5 py-3 border-b-2 border-ink font-mono text-xs font-bold uppercase tracking-wider">
                02 / SHIPPING ADDRESS
              </div>
              <div className="p-5 sm:p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="First name *"
                    aria-label="First name"
                    className="w-full h-11 px-3.5 border-2 border-ink bg-paper font-body text-sm text-ink placeholder:text-annot focus:outline-none focus:border-violet"
                  />
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Last name *"
                    aria-label="Last name"
                    className="w-full h-11 px-3.5 border-2 border-ink bg-paper font-body text-sm text-ink placeholder:text-annot focus:outline-none focus:border-violet"
                  />
                </div>

                <input
                  type="text"
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="Street address, apartment, suite *"
                  aria-label="Street address"
                  className="w-full h-11 px-3.5 border-2 border-ink bg-paper font-body text-sm text-ink placeholder:text-annot focus:outline-none focus:border-violet"
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City *"
                    aria-label="City"
                    className="w-full h-11 px-3.5 border-2 border-ink bg-paper font-body text-sm text-ink placeholder:text-annot focus:outline-none focus:border-violet"
                  />
                  <input
                    type="text"
                    value={stateRegion}
                    onChange={(e) => setStateRegion(e.target.value)}
                    placeholder="State / Province"
                    aria-label="State or Province"
                    className="w-full h-11 px-3.5 border-2 border-ink bg-paper font-body text-sm text-ink placeholder:text-annot focus:outline-none focus:border-violet"
                  />
                  <input
                    type="text"
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="Postal code *"
                    aria-label="Postal code"
                    className="w-full h-11 px-3.5 border-2 border-ink bg-paper font-body text-sm text-ink placeholder:text-annot focus:outline-none focus:border-violet"
                  />
                </div>

                <div className="relative">
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    aria-label="Country"
                    className="w-full h-11 px-3.5 pr-9 border-2 border-ink bg-paper font-mono text-xs font-bold uppercase tracking-wider text-ink appearance-none cursor-pointer focus:outline-none focus:border-violet"
                  >
                    <option value="Indonesia">COUNTRY: INDONESIA</option>
                    <option value="United States">COUNTRY: UNITED STATES</option>
                    <option value="Singapore">COUNTRY: SINGAPORE</option>
                    <option value="Japan">COUNTRY: JAPAN</option>
                    <option value="Other">COUNTRY: INTERNATIONAL</option>
                  </select>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 font-mono text-xs font-bold"
                  >
                    ▾
                  </span>
                </div>
              </div>
            </section>

            {/* 03 / SHIPPING METHOD */}
            <section className="border-2 border-ink bg-paper zs-shadow-sm overflow-hidden">
              <div className="bg-obsidian text-paper px-5 py-3 border-b-2 border-ink font-mono text-xs font-bold uppercase tracking-wider">
                03 / SHIPPING METHOD
              </div>
              <div className="p-5 sm:p-6 space-y-3">
                <label
                  className={`flex items-center justify-between gap-4 p-4 border-2 cursor-pointer transition-colors ${
                    shippingMethod === "standard"
                      ? "border-violet bg-paper-dim/70"
                      : "border-ink bg-paper hover:bg-paper-dim/40"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="shippingMethod"
                      value="standard"
                      checked={shippingMethod === "standard"}
                      onChange={() => setShippingMethod("standard")}
                      className="w-4 h-4 accent-violet cursor-pointer"
                    />
                    <span className="font-body text-sm font-bold text-ink">
                      Standard Shipping (3–5 business days)
                    </span>
                  </div>
                  <span
                    className={`font-mono text-xs font-bold uppercase shrink-0 ${
                      standardIsFree ? "text-success" : "text-ink"
                    }`}
                  >
                    {standardIsFree
                      ? "FREE ($5 VALUE)"
                      : formatMoney(STANDARD_SHIPPING_CENTS)}
                  </span>
                </label>

                <label
                  className={`flex items-center justify-between gap-4 p-4 border-2 cursor-pointer transition-colors ${
                    shippingMethod === "express"
                      ? "border-violet bg-paper-dim/70"
                      : "border-ink bg-paper hover:bg-paper-dim/40"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="shippingMethod"
                      value="express"
                      checked={shippingMethod === "express"}
                      onChange={() => setShippingMethod("express")}
                      className="w-4 h-4 accent-violet cursor-pointer"
                    />
                    <span className="font-body text-sm font-bold text-ink">
                      Express Courier (1–2 business days)
                    </span>
                  </div>
                  <span className="font-mono text-xs font-bold text-ink shrink-0">
                    {formatMoney(EXPRESS_SHIPPING_CENTS)}
                  </span>
                </label>
              </div>
            </section>

            {/* 04 / PAYMENT (MIDTRANS SANDBOX SNAP) */}
            <section className="border-2 border-ink bg-paper zs-shadow-sm overflow-hidden">
              <div className="bg-obsidian text-paper px-5 py-3 border-b-2 border-ink flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
                <span>04 / PAYMENT</span>
                <span className="text-lilac">MIDTRANS SNAP</span>
              </div>
              <div className="p-5 sm:p-6 space-y-4">
                <div className="border-2 border-violet bg-paper-dim/60 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <CreditCard className="w-5 h-5 text-violet" />
                      <span className="font-body text-sm font-bold text-ink">
                        Midtrans Snap Payment Popup
                      </span>
                    </div>
                    <Badge tone="lilac">
                      {isProduction ? "LIVE" : "SANDBOX TEST MODE"}
                    </Badge>
                  </div>

                  <p className="font-body text-xs sm:text-sm text-ink-soft leading-relaxed">
                    Click <strong className="text-ink">PAY</strong> below to open
                    the secure Midtrans Snap popup. Test with Sandbox Credit
                    Card, Virtual Account (BCA / BNI / BRI / Mandiri), QRIS, or
                    GoPay — no real money is charged.
                  </p>

                  <div className="flex flex-wrap gap-2 pt-1 font-mono text-[10px] font-bold uppercase">
                    {["QRIS", "GOPAY", "BCA / BNI VA", "CREDIT / DEBIT CARD"].map(
                      (ch) => (
                        <span
                          key={ch}
                          className="px-2.5 py-1 bg-paper border-2 border-ink text-ink"
                        >
                          {ch}
                        </span>
                      )
                    )}
                  </div>

                  <div className="pt-2 border-t border-ink/20 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="text-ink-soft uppercase">
                      MIDTRANS CHARGE (IDR):
                    </span>
                    <span className="font-bold text-ink tabular-nums">
                      {formatIdr(pricing.midtransGrossAmountIdr)}
                    </span>
                  </div>
                </div>

                {errorMessage && (
                  <div className="border-2 border-sale bg-sale/10 px-4 py-3 font-mono text-xs font-bold text-sale">
                    ⚠ {errorMessage}
                  </div>
                )}

                {statusMessage && !errorMessage && (
                  <div className="border-2 border-ink bg-paper-dim px-4 py-3 font-mono text-xs font-bold text-ink">
                    ● {statusMessage}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-4 px-6 bg-violet text-paper border-2 border-ink font-mono text-sm font-bold uppercase tracking-wider zs-shadow-md hover:bg-violet-deep hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[8px_8px_0_#0A090D] active:translate-x-0.5 active:translate-y-0.5 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {submitting
                    ? "LAUNCHING MIDTRANS SNAP..."
                    : `PAY ${formatMoney(pricing.totalCents)}`}
                </button>

                <p className="flex items-center justify-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-ink-soft">
                  <ShieldCheck className="w-3.5 h-3.5 text-success" />
                  SERVER-VERIFIED INVENTORY &amp; SHA-512 WEBHOOK PROTECTION
                </p>
              </div>
            </section>
          </div>

          {/* ==============================================================
              RIGHT: ITEMS IN BAG + ORDER SUMMARY
             ============================================================== */}
          <aside className="space-y-6 lg:sticky lg:top-24">
            {/* Items in Bag */}
            <div className="border-2 border-ink bg-paper zs-shadow-md overflow-hidden">
              <div className="bg-obsidian text-paper px-5 py-3 border-b-2 border-ink flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
                <span>ITEMS IN BAG ({itemCount})</span>
                <Link
                  href="/cart"
                  className="text-lilac underline hover:text-paper text-[10px]"
                >
                  EDIT
                </Link>
              </div>
              <div className="p-4 space-y-3 max-h-[300px] overflow-y-auto">
                {items.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 border-2 border-ink shrink-0 overflow-hidden">
                        <ProductArtwork
                          category={item.category}
                          name={item.name}
                          colorHex={item.colorHex}
                          compact
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-body text-xs font-bold text-ink truncate">
                          {item.name} ({item.size}) &times; {item.quantity}
                        </p>
                        <p className="font-mono text-[10px] uppercase text-ink-soft truncate">
                          {item.colorName}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-bold text-ink tabular-nums shrink-0">
                      {formatMoney(item.unitPriceCents * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Order Summary */}
            <div className="border-2 border-ink bg-paper zs-shadow-md overflow-hidden">
              <div className="bg-obsidian text-paper px-5 py-3 border-b-2 border-ink flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
                <span>ORDER SUMMARY</span>
                <span className="text-lilac tabular-nums">
                  {itemCount} {itemCount === 1 ? "ITEM" : "ITEMS"}
                </span>
              </div>

              <div className="p-5 space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-body text-ink-soft">Subtotal</span>
                  <span className="font-mono font-bold text-ink tabular-nums">
                    {formatMoney(pricing.subtotalCents)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="font-body text-ink-soft">
                    Shipping (
                    {shippingMethod === "express" ? "Express" : "Standard"})
                  </span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      pricing.shippingCents === 0 ? "text-success" : "text-ink"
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

                <div className="border-t-2 border-ink pt-3.5 flex items-baseline justify-between">
                  <span className="font-display text-2xl uppercase tracking-wide text-ink">
                    TOTAL
                  </span>
                  <div className="text-right font-mono tabular-nums">
                    <p className="text-xl font-bold text-ink">
                      {formatMoney(pricing.totalCents)}
                    </p>
                    <p className="text-[10px] text-ink-soft">
                      ≈ {formatIdr(pricing.midtransGrossAmountIdr)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}
