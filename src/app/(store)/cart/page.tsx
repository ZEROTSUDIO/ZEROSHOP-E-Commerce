import type { Metadata } from "next";
import { CartPageClient } from "@/components/store/CartPageClient";

export const metadata: Metadata = {
  title: "Your Cart — ZEROSHOP",
  description: "Review your ZeroShop merch bag and apply promo codes before checkout.",
};

export default function CartPage() {
  return <CartPageClient />;
}
