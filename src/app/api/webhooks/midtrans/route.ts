import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  mapMidtransTransactionStatus,
  verifyMidtransSignature,
} from "@/lib/midtrans";

interface MidtransWebhookBody {
  order_id?: string;
  status_code?: string;
  gross_amount?: string;
  signature_key?: string;
  transaction_id?: string;
  transaction_status?: string;
  fraud_status?: string;
  payment_type?: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as MidtransWebhookBody;

    const orderId = body.order_id ?? "";
    const statusCode = body.status_code ?? "";
    const grossAmount = body.gross_amount ?? "";
    const signatureKey = body.signature_key ?? "";

    if (!orderId || !statusCode || !grossAmount || !signatureKey) {
      return NextResponse.json(
        { error: "Missing required Midtrans notification fields." },
        { status: 400 }
      );
    }

    // Verify authentic Midtrans SHA-512 signature
    const isValid = verifyMidtransSignature({
      orderId,
      statusCode,
      grossAmount,
      signatureKey,
    });

    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid Midtrans signature." },
        { status: 401 }
      );
    }

    const mapped = mapMidtransTransactionStatus(
      body.transaction_status,
      body.fraud_status
    );

    const admin = createAdminClient();

    if (mapped.shouldFinalize) {
      const { error: rpcErr } = await admin.rpc(
        "finalize_midtrans_order_payment",
        {
          p_midtrans_order_id: orderId,
          p_transaction_id: body.transaction_id ?? "",
          p_payment_type: body.payment_type ?? "midtrans_snap",
        }
      );

      if (rpcErr) {
        return NextResponse.json(
          { error: "Failed to finalize order payment." },
          { status: 500 }
        );
      }
    } else {
      const { error: updateErr } = await admin
        .from("orders")
        .update({
          payment_status: mapped.paymentStatus,
          payment_type: body.payment_type ?? null,
          midtrans_transaction_id: body.transaction_id ?? null,
          status: mapped.orderStatus,
        })
        .eq("midtrans_order_id", orderId);

      if (updateErr) {
        return NextResponse.json(
          { error: "Failed to update order status." },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      received: true,
      order_id: orderId,
      payment_status: mapped.paymentStatus,
    });
  } catch {
    return NextResponse.json(
      { error: "Malformed Midtrans webhook payload." },
      { status: 400 }
    );
  }
}
