"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Clock,
  CreditCard,
  RefreshCw,
  Truck,
  XCircle,
} from "lucide-react";
import type { OrderWithItems, ShippingAddress } from "@/types/database";
import { formatIdr, formatMoney } from "@/lib/format";
import { loadMidtransSnapScript } from "@/lib/midtrans-client";

interface OrderStatusClientProps {
  order: OrderWithItems;
  orderSlug: string;
  midtransClientKey: string;
  midtransSnapUrl: string;
}

export function OrderStatusClient({
  order,
  orderSlug,
  midtransClientKey,
  midtransSnapUrl,
}: OrderStatusClientProps) {
  const router = useRouter();
  const [syncing, setSyncing] = useState(false);
  const [paying, setPaying] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const isPaid = order.payment_status === "paid";
  const isPending = order.payment_status === "pending";
  const isFailed =
    order.payment_status === "failed" ||
    order.payment_status === "expired" ||
    order.payment_status === "refunded";

  const itemCount = order.order_items.reduce((sum, i) => sum + i.quantity, 0);
  const address = (order.shipping_address ?? {}) as Partial<ShippingAddress>;

  const handleSyncStatus = async () => {
    setSyncing(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(orderSlug)}/sync`,
        { method: "POST" }
      );
      const data = (await res.json()) as {
        synced?: boolean;
        payment_status?: string;
        transaction_status?: string;
      };
      if (data.synced) {
        setFeedback(
          `Synced with Midtrans (${(
            data.transaction_status ?? data.payment_status ?? "updated"
          ).toUpperCase()}).`
        );
      } else {
        setFeedback(
          "No completed payment found in Midtrans yet. Complete payment in Snap to confirm."
        );
      }
      router.refresh();
    } catch {
      setFeedback("Unable to reach Midtrans right now. Please try again.");
    } finally {
      setSyncing(false);
    }
  };

  const handleRetryPayment = async () => {
    if (!order.midtrans_snap_token || !midtransClientKey) {
      setFeedback("No active Midtrans Snap token available for this order.");
      return;
    }

    setPaying(true);
    setFeedback(null);
    try {
      await loadMidtransSnapScript(midtransSnapUrl, midtransClientKey);
      if (!window.snap) {
        throw new Error("Midtrans Snap popup could not initialize.");
      }

      window.snap.pay(order.midtrans_snap_token, {
        onSuccess: () => {
          setPaying(false);
          void handleSyncStatus();
        },
        onPending: () => {
          setPaying(false);
          void handleSyncStatus();
        },
        onError: () => {
          setPaying(false);
          setFeedback("Payment failed in Midtrans Sandbox. Please try again.");
        },
        onClose: () => {
          setPaying(false);
          void handleSyncStatus();
        },
      });
    } catch (err) {
      setPaying(false);
      setFeedback(
        err instanceof Error ? err.message : "Could not open Midtrans Snap."
      );
    }
  };

  const statusPillText = isPaid
    ? `ORDER ${order.order_code} · CONFIRMED`
    : isPending
    ? `ORDER ${order.order_code} · PAYMENT PENDING`
    : `ORDER ${order.order_code} · ${order.payment_status.toUpperCase()}`;

  return (
    <div className="bg-paper text-ink py-14 sm:py-16 px-4 sm:px-6">
      <div className="max-w-xl mx-auto flex flex-col items-center text-center space-y-6">
        {/* ================================================================
            STATUS ICON SQUARE + TILTED WASHI TAPE BADGE
           ================================================================ */}
        <div className="relative inline-flex items-center justify-center pt-2">
          <span className="absolute -top-2 -right-14 z-20 bg-lilac text-ink border-2 border-ink px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider rotate-[4deg] shadow-[2px_2px_0_#0A090D] select-none">
            {isPaid ? "THANK YOU!" : isPending ? "ACTION NEEDED" : "CLOSED"}
          </span>

          {isPaid ? (
            <div className="w-20 h-20 bg-success border-2 border-ink zs-shadow-sm flex items-center justify-center">
              <Check className="w-10 h-10 text-paper" strokeWidth={3} />
            </div>
          ) : isPending ? (
            <div className="w-20 h-20 bg-warning border-2 border-ink zs-shadow-sm flex items-center justify-center">
              <Clock className="w-10 h-10 text-ink" strokeWidth={2.8} />
            </div>
          ) : (
            <div className="w-20 h-20 bg-sale border-2 border-ink zs-shadow-sm flex items-center justify-center">
              <XCircle className="w-10 h-10 text-paper" strokeWidth={2.8} />
            </div>
          )}
        </div>

        {/* Display Heading */}
        <div className="space-y-3">
          <h1 className="font-display text-5xl sm:text-6xl uppercase tracking-wide text-ink leading-none">
            {isPaid
              ? "ORDER CONFIRMED"
              : isPending
              ? "PAYMENT PENDING"
              : "ORDER CANCELLED"}
          </h1>

          <div className="inline-flex flex-wrap items-center justify-center gap-2 px-4 py-1.5 border-2 border-ink bg-paper font-mono text-xs font-bold uppercase tracking-wider text-ink">
            <span>{statusPillText}</span>
            {order.payment_type && (
              <span className="text-violet">
                · {order.payment_type.replace(/_/g, " ").toUpperCase()}
              </span>
            )}
          </div>
        </div>

        {/* Subcopy */}
        <p className="font-body text-sm sm:text-base text-ink-soft max-w-md leading-relaxed">
          {isPaid ? (
            <>
              A confirmation receipt is on its way to{" "}
              <strong className="text-ink">{order.email}</strong>. Your merch
              will ship within 24 hours.
            </>
          ) : isPending ? (
            <>
              We reserved order <strong className="text-ink">{order.order_code}</strong>{" "}
              for <strong className="text-ink">{order.email}</strong>. Complete
              your Midtrans Sandbox payment below to confirm dispatch.
            </>
          ) : (
            <>
              This payment session ({order.payment_status}) was not completed.
              You can place a fresh order anytime from the storefront.
            </>
          )}
        </p>

        {/* Pending Payment Action Bar */}
        {isPending && (
          <div className="w-full flex flex-col sm:flex-row gap-3">
            {order.midtrans_snap_token && (
              <button
                type="button"
                disabled={paying}
                onClick={handleRetryPayment}
                className="flex-1 py-3.5 px-5 bg-violet text-paper border-2 border-ink font-mono text-xs font-bold uppercase tracking-wider zs-shadow-sm hover:bg-violet-deep transition-colors cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <CreditCard className="w-4 h-4" />
                {paying ? "OPENING SNAP..." : "COMPLETE PAYMENT NOW"}
              </button>
            )}
            <button
              type="button"
              disabled={syncing}
              onClick={handleSyncStatus}
              className="py-3.5 px-5 bg-paper text-ink border-2 border-ink font-mono text-xs font-bold uppercase tracking-wider zs-shadow-sm hover:bg-paper-dim transition-colors cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <RefreshCw
                className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`}
              />
              {syncing ? "CHECKING..." : "REFRESH STATUS"}
            </button>
          </div>
        )}

        {feedback && (
          <div className="w-full border-2 border-ink bg-paper-dim px-4 py-2.5 font-mono text-xs font-bold text-ink text-left">
            ● {feedback}
          </div>
        )}

        {/* ================================================================
            CENTERED ORDER SUMMARY CARD
           ================================================================ */}
        <div className="w-full border-2 border-ink bg-paper zs-shadow-md text-left overflow-hidden mt-2">
          {/* Obsidian Header */}
          <div className="bg-obsidian text-paper px-5 py-3.5 border-b-2 border-ink flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
            <span>ORDER {order.order_code}</span>
            <span className="text-lilac tabular-nums">
              {itemCount} {itemCount === 1 ? "ITEM" : "ITEMS"}
            </span>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {/* Line Items */}
            <div className="space-y-2.5 pb-4 border-b border-ink/20">
              {order.order_items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 text-sm"
                >
                  <div>
                    <p className="font-body font-bold text-ink">
                      {item.title} &times; {item.quantity}
                    </p>
                    <p className="font-mono text-[10px] uppercase text-ink-soft">
                      {item.variant_label}
                    </p>
                  </div>
                  <span className="font-mono font-bold text-ink tabular-nums shrink-0">
                    {formatMoney(item.unit_price_cents * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Pricing Breakdown */}
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-body text-ink-soft">Subtotal</span>
                <span className="font-mono font-bold text-ink tabular-nums">
                  {formatMoney(order.subtotal_cents)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="font-body text-ink-soft">Shipping</span>
                <span
                  className={`font-mono font-bold tabular-nums ${
                    order.shipping_cents === 0 ? "text-success" : "text-ink"
                  }`}
                >
                  {order.shipping_cents === 0
                    ? "FREE"
                    : formatMoney(order.shipping_cents)}
                </span>
              </div>

              {order.discount_cents > 0 && (
                <div className="flex items-center justify-between">
                  <span className="font-body text-ink-soft">
                    Discount{order.promo_code ? ` (${order.promo_code})` : ""}
                  </span>
                  <span className="font-mono font-bold text-sale tabular-nums">
                    -{formatMoney(order.discount_cents)}
                  </span>
                </div>
              )}
            </div>

            {/* Total */}
            <div className="border-t-2 border-ink pt-4 flex items-baseline justify-between">
              <span className="font-display text-2xl uppercase tracking-wide text-ink">
                TOTAL
              </span>
              <div className="text-right font-mono tabular-nums">
                <p className="text-xl font-bold text-ink">
                  {formatMoney(order.total_cents)}
                </p>
                {order.midtrans_gross_amount_idr && (
                  <p className="text-[10px] text-ink-soft">
                    {formatIdr(order.midtrans_gross_amount_idr)} (Midtrans)
                  </p>
                )}
              </div>
            </div>

            {/* Shipping Destination & Tracking */}
            {(address.line1 || order.tracking_number) && (
              <div className="border-t border-ink/20 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                {address.line1 && (
                  <div className="space-y-1">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-soft">
                      SHIP TO
                    </p>
                    <p className="font-body font-bold text-ink">
                      {order.customer_name}
                    </p>
                    <p className="font-body text-ink-soft">
                      {address.line1}
                      {address.city ? `, ${address.city}` : ""}
                      {address.postal_code ? ` ${address.postal_code}` : ""}
                    </p>
                  </div>
                )}

                {order.tracking_number && (
                  <div className="space-y-1">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-soft flex items-center gap-1">
                      <Truck className="w-3 h-3 text-violet" /> TRACKING
                    </p>
                    <p className="font-mono font-bold text-ink">
                      {order.tracking_number}
                    </p>
                    <p className="font-body text-ink-soft">
                      {order.carrier ?? "Studio Courier"} ·{" "}
                      {order.status.toUpperCase()}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Primary CTA */}
            <Link
              href="/shop"
              className="flex items-center justify-center w-full py-3.5 px-5 bg-violet text-paper border-2 border-ink font-mono text-xs font-bold uppercase tracking-wider zs-shadow-sm hover:bg-violet-deep hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#0A090D] transition-all"
            >
              {isFailed ? "RETURN TO SHOP" : "CONTINUE SHOPPING"}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
