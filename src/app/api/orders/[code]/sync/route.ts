import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  fetchMidtransTransactionStatus,
  mapMidtransTransactionStatus,
} from "@/lib/midtrans";

function normalizeOrderCode(raw: string): string {
  const decoded = decodeURIComponent(raw).trim().toUpperCase();
  return decoded.startsWith("#") ? decoded : `#${decoded}`;
}

/**
 * Server-side status sync against Midtrans Sandbox Core API (/v2/{order_id}/status).
 * Allows localhost checkout testing (where external Midtrans webhooks can't reach
 * localhost without a tunnel) AND manual status refresh on /orders/[code].
 */
export async function POST(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const orderCode = normalizeOrderCode(code);
    const admin = createAdminClient();

    const { data: order, error } = await admin
      .from("orders")
      .select(
        "id, order_code, status, payment_status, payment_type, midtrans_order_id"
      )
      .eq("order_code", orderCode)
      .maybeSingle();

    if (error || !order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    if (!order.midtrans_order_id) {
      return NextResponse.json({
        synced: false,
        payment_status: order.payment_status,
        status: order.status,
      });
    }

    const midtransStatus = await fetchMidtransTransactionStatus(
      order.midtrans_order_id
    );

    if (!midtransStatus || !midtransStatus.transaction_status) {
      return NextResponse.json({
        synced: false,
        payment_status: order.payment_status,
        status: order.status,
      });
    }

    const mapped = mapMidtransTransactionStatus(
      midtransStatus.transaction_status,
      midtransStatus.fraud_status
    );

    if (mapped.shouldFinalize) {
      await admin.rpc("finalize_midtrans_order_payment", {
        p_midtrans_order_id: order.midtrans_order_id,
        p_transaction_id: midtransStatus.transaction_id ?? "",
        p_payment_type: midtransStatus.payment_type ?? "midtrans_snap",
      });
    } else if (
      order.payment_status !== "paid" &&
      (mapped.paymentStatus !== order.payment_status ||
        midtransStatus.payment_type !== order.payment_type)
    ) {
      await admin
        .from("orders")
        .update({
          payment_status: mapped.paymentStatus,
          payment_type: midtransStatus.payment_type ?? order.payment_type,
          midtrans_transaction_id: midtransStatus.transaction_id ?? null,
          status: mapped.orderStatus,
        })
        .eq("id", order.id);
    }

    return NextResponse.json({
      synced: true,
      transaction_status: midtransStatus.transaction_status,
      payment_type: midtransStatus.payment_type ?? order.payment_type,
      payment_status:
        order.payment_status === "paid" ? "paid" : mapped.paymentStatus,
      status: order.payment_status === "paid" ? order.status : mapped.orderStatus,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to sync payment status." },
      { status: 500 }
    );
  }
}
