import type { PromoDiscountType, ShippingMethod } from "@/types/database";
import {
  EXPRESS_SHIPPING_CENTS,
  FREE_SHIPPING_THRESHOLD_CENTS,
  STANDARD_SHIPPING_CENTS,
  centsToMidtransIdr,
} from "@/lib/format";

export interface PromoLike {
  code: string;
  description?: string;
  discountType: PromoDiscountType;
  discountValue: number;
  minOrderCents: number;
}

export interface OrderPricingBreakdown {
  subtotalCents: number;
  shippingCents: number;
  discountCents: number;
  totalCents: number;
  midtransGrossAmountIdr: number;
  freeShippingUnlocked: boolean;
  promoEligible: boolean;
  promoIneligibleReason: string | null;
}

export function calculateOrderPricing({
  subtotalCents,
  shippingMethod = "standard",
  promo = null,
}: {
  subtotalCents: number;
  shippingMethod?: ShippingMethod;
  promo?: PromoLike | null;
}): OrderPricingBreakdown {
  const safeSubtotal = Math.max(0, Math.round(subtotalCents));

  let promoEligible = false;
  let promoIneligibleReason: string | null = null;
  let discountCents = 0;

  if (promo) {
    if (safeSubtotal < promo.minOrderCents) {
      promoEligible = false;
      promoIneligibleReason = `${promo.code} requires a minimum subtotal of $${(
        promo.minOrderCents / 100
      ).toFixed(2)}.`;
    } else {
      promoEligible = true;
      if (promo.discountType === "percent") {
        discountCents = Math.min(
          safeSubtotal,
          Math.round((safeSubtotal * promo.discountValue) / 100)
        );
      } else if (promo.discountType === "fixed") {
        discountCents = Math.min(safeSubtotal, promo.discountValue);
      }
    }
  }

  const freeShippingByThreshold = safeSubtotal >= FREE_SHIPPING_THRESHOLD_CENTS;
  const freeShippingByPromo =
    promoEligible && promo?.discountType === "free_shipping";
  const freeShippingUnlocked = freeShippingByThreshold || freeShippingByPromo;

  let shippingCents = 0;
  if (safeSubtotal > 0) {
    if (shippingMethod === "express") {
      shippingCents = EXPRESS_SHIPPING_CENTS;
    } else {
      shippingCents = freeShippingUnlocked ? 0 : STANDARD_SHIPPING_CENTS;
    }
  }

  const totalCents = Math.max(0, safeSubtotal - discountCents + shippingCents);
  const midtransGrossAmountIdr =
    totalCents > 0 ? centsToMidtransIdr(totalCents) : 0;

  return {
    subtotalCents: safeSubtotal,
    shippingCents,
    discountCents,
    totalCents,
    midtransGrossAmountIdr,
    freeShippingUnlocked,
    promoEligible,
    promoIneligibleReason,
  };
}
