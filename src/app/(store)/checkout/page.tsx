import type { Metadata } from "next";
import {
  getMidtransSnapScriptUrl,
  isMidtransProduction,
} from "@/lib/midtrans";
import { CheckoutClient } from "@/components/store/CheckoutClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Secure Checkout — ZEROSHOP",
  description: "Complete your ZeroShop merch order via Midtrans Sandbox Snap.",
};

export default function CheckoutPage() {
  return (
    <CheckoutClient
      midtransClientKey={process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY ?? ""}
      midtransSnapUrl={getMidtransSnapScriptUrl()}
      isProduction={isMidtransProduction()}
    />
  );
}
