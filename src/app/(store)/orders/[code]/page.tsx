import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import type { OrderWithItems } from "@/types/database";
import {
  fetchMidtransTransactionStatus,
  getMidtransSnapScriptUrl,
  mapMidtransTransactionStatus,
} from "@/lib/midtrans";
import { OrderStatusClient } from "@/components/store/OrderStatusClient";

export const dynamic = "force-dynamic";

interface OrderPageProps {
  params: Promise<{ code: string }>;
}

function normalizeOrderCode(raw: string): { code: string; slug: string } {
  const decoded = decodeURIComponent(raw).trim().toUpperCase();
  const slug = decoded.replace(/^#/, "");
  return { code: `#${slug}`, slug };
}

export async function generateMetadata({
  params,
}: OrderPageProps): Promise<Metadata> {
  const { code } = await params;
  const normalized = normalizeOrderCode(code);
  return {
    title: `Order ${normalized.code} — ZEROSHOP`,
    description: `Order summary and Midtrans payment status for ${normalized.code}.`,
  };
}

export default async function OrderStatusPage({ params }: OrderPageProps) {
  const { code } = await params;
  const normalized = normalizeOrderCode(code);
  const admin = createAdminClient();

  const { data: initialData } = await admin
    .from("orders")
    .select("*, order_items(*)")
    .eq("order_code", normalized.code)
    .maybeSingle();

  if (!initialData) {
    notFound();
  }

  let order = initialData as OrderWithItems;

  // If the order is still pending and has a Midtrans order ID, check Midtrans
  // Sandbox status automatically on page load (handles redirect-back flows).
  if (
    order.payment_status === "pending" &&
    order.midtrans_order_id &&
    !order.midtrans_order_id.endsWith("-SB")
  ) {
    try {
      const statusRes = await fetchMidtransTransactionStatus(
        order.midtrans_order_id
      );
      if (statusRes?.transaction_status) {
        const mapped = mapMidtransTransactionStatus(
          statusRes.transaction_status,
          statusRes.fraud_status
        );
        if (mapped.shouldFinalize) {
          await admin.rpc("finalize_midtrans_order_payment", {
            p_midtrans_order_id: order.midtrans_order_id,
            p_transaction_id: statusRes.transaction_id ?? "",
            p_payment_type: statusRes.payment_type ?? "midtrans_snap",
          });
          const { data: refreshed } = await admin
            .from("orders")
            .select("*, order_items(*)")
            .eq("id", order.id)
            .maybeSingle();
          if (refreshed) order = refreshed as OrderWithItems;
        } else if (mapped.paymentStatus !== order.payment_status) {
          await admin
            .from("orders")
            .update({
              payment_status: mapped.paymentStatus,
              payment_type: statusRes.payment_type ?? order.payment_type,
              midtrans_transaction_id: statusRes.transaction_id ?? null,
              status: mapped.orderStatus,
            })
            .eq("id", order.id);
          const { data: refreshed } = await admin
            .from("orders")
            .select("*, order_items(*)")
            .eq("id", order.id)
            .maybeSingle();
          if (refreshed) order = refreshed as OrderWithItems;
        }
      }
    } catch {
      // Non-fatal: render current DB state and allow manual refresh button
    }
  }

  return (
    <OrderStatusClient
      order={order}
      orderSlug={normalized.slug}
      midtransClientKey={process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY ?? ""}
      midtransSnapUrl={getMidtransSnapScriptUrl()}
    />
  );
}
