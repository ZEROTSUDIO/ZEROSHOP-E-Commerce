import type { ProductCategory } from "@/types/database";

export const FREE_SHIPPING_THRESHOLD_CENTS = 5000; // $50.00
export const STANDARD_SHIPPING_CENTS = 500; // $5.00
export const EXPRESS_SHIPPING_CENTS = 1500; // $15.00
export const USD_TO_IDR_SANDBOX_RATE = 16000; // 1 USD = Rp 16,000 for Midtrans Sandbox

export function formatMoney(cents: number): string {
  const dollars = cents / 100;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(dollars);
}

export function formatIdr(idr: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Math.round(idr));
}

export function centsToMidtransIdr(cents: number): number {
  return Math.max(1000, Math.round((cents / 100) * USD_TO_IDR_SANDBOX_RATE));
}

export function getDiscountPercent(
  priceCents: number,
  compareAtCents: number | null
): number | null {
  if (!compareAtCents || compareAtCents <= priceCents) return null;
  return Math.round(((compareAtCents - priceCents) / compareAtCents) * 100);
}

export function formatCategoryLabel(category: ProductCategory | string): string {
  switch (category) {
    case "tees":
      return "TEES";
    case "hoodies":
      return "HOODIES";
    case "mousepads":
      return "MOUSEPADS";
    case "keychains":
      return "KEYCHAINS";
    default:
      return category.toUpperCase();
  }
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
