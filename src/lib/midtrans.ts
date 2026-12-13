import crypto from "crypto";
import type { OrderStatus, PaymentStatus } from "@/types/database";

export function isMidtransProduction(): boolean {
  return process.env.MIDTRANS_IS_PRODUCTION === "true";
}

export function getMidtransSnapScriptUrl(): string {
  return isMidtransProduction()
    ? "https://app.midtrans.com/snap/snap.js"
    : "https://app.sandbox.midtrans.com/snap/snap.js";
}

function getMidtransSnapApiUrl(): string {
  return isMidtransProduction()
    ? "https://app.midtrans.com/snap/v1/transactions"
    : "https://app.sandbox.midtrans.com/snap/v1/transactions";
}

function getMidtransCoreApiBaseUrl(): string {
  return isMidtransProduction()
    ? "https://api.midtrans.com/v2"
    : "https://api.sandbox.midtrans.com/v2";
}

function getMidtransAuthHeader(): string {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) {
    throw new Error("Missing MIDTRANS_SERVER_KEY environment variable.");
  }
  const encoded = Buffer.from(`${serverKey}:`).toString("base64");
  return `Basic ${encoded}`;
}

export interface MidtransSnapItemDetail {
  id: string;
  price: number; // Whole IDR integer
  quantity: number;
  name: string;
}

export interface CreateMidtransSnapParams {
  midtransOrderId: string;
  grossAmountIdr: number;
  customerName: string;
  email: string;
  phone?: string;
  itemDetails: MidtransSnapItemDetail[];
  finishUrl?: string;
}

export interface CreateMidtransSnapResult {
  token: string;
  redirect_url: string;
}

export async function createMidtransSnapTransaction(
  params: CreateMidtransSnapParams
): Promise<CreateMidtransSnapResult> {
  const [firstName, ...rest] = params.customerName.trim().split(/\s+/);
  const lastName = rest.join(" ");

  // Midtrans strictly requires sum(item.price * item.quantity) === gross_amount.
  // Reconcile any rounding remainder with an adjustment item if needed.
  const items = params.itemDetails.map((item) => ({
    ...item,
    name: item.name.slice(0, 50),
    price: Math.round(item.price),
  }));
  const itemSum = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const delta = Math.round(params.grossAmountIdr) - itemSum;
  if (delta !== 0) {
    items.push({
      id: "FX-ROUNDING",
      name: delta > 0 ? "FX / Handling Adjustment" : "Promo / FX Adjustment",
      price: delta,
      quantity: 1,
    });
  }

  const payload: Record<string, unknown> = {
    transaction_details: {
      order_id: params.midtransOrderId,
      gross_amount: Math.round(params.grossAmountIdr),
    },
    item_details: items,
    customer_details: {
      first_name: firstName || "Customer",
      last_name: lastName || undefined,
      email: params.email,
      phone: params.phone || undefined,
    },
    credit_card: {
      secure: true,
    },
  };

  if (params.finishUrl) {
    payload.callbacks = {
      finish: params.finishUrl,
    };
  }

  const response = await fetch(getMidtransSnapApiUrl(), {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: getMidtransAuthHeader(),
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const data = (await response.json()) as {
    token?: string;
    redirect_url?: string;
    error_messages?: string[];
  };

  if (!response.ok || !data.token) {
    const errMsg =
      data.error_messages?.join("; ") ||
      `Midtrans Snap API error (${response.status})`;
    throw new Error(errMsg);
  }

  return {
    token: data.token,
    redirect_url: data.redirect_url ?? "",
  };
}

export interface MidtransTransactionStatusResponse {
  status_code?: string;
  status_message?: string;
  transaction_id?: string;
  order_id?: string;
  gross_amount?: string;
  payment_type?: string;
  transaction_status?: string;
  fraud_status?: string;
}

export async function fetchMidtransTransactionStatus(
  midtransOrderId: string
): Promise<MidtransTransactionStatusResponse | null> {
  const response = await fetch(
    `${getMidtransCoreApiBaseUrl()}/${encodeURIComponent(midtransOrderId)}/status`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: getMidtransAuthHeader(),
      },
      cache: "no-store",
    }
  );

  if (response.status === 404) {
    return null;
  }

  const data = (await response.json()) as MidtransTransactionStatusResponse;
  if (!response.ok) {
    return null;
  }
  return data;
}

/**
 * Verifies Midtrans webhook notification SHA-512 signature:
 * SHA512(order_id + status_code + gross_amount + ServerKey)
 */
export function verifyMidtransSignature({
  orderId,
  statusCode,
  grossAmount,
  signatureKey,
}: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
}): boolean {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey || !signatureKey) return false;

  const expected = crypto
    .createHash("sha512")
    .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(signatureKey.toLowerCase(), "utf8");

  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function mapMidtransTransactionStatus(
  transactionStatus?: string,
  fraudStatus?: string
): {
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  shouldFinalize: boolean;
} {
  const tx = (transactionStatus ?? "").toLowerCase();
  const fraud = (fraudStatus ?? "").toLowerCase();

  if (tx === "settlement") {
    return { paymentStatus: "paid", orderStatus: "paid", shouldFinalize: true };
  }

  if (tx === "capture") {
    if (fraud === "challenge") {
      return {
        paymentStatus: "pending",
        orderStatus: "pending_payment",
        shouldFinalize: false,
      };
    }
    if (fraud === "deny") {
      return {
        paymentStatus: "failed",
        orderStatus: "cancelled",
        shouldFinalize: false,
      };
    }
    return { paymentStatus: "paid", orderStatus: "paid", shouldFinalize: true };
  }

  if (tx === "pending") {
    return {
      paymentStatus: "pending",
      orderStatus: "pending_payment",
      shouldFinalize: false,
    };
  }

  if (tx === "expire") {
    return {
      paymentStatus: "expired",
      orderStatus: "cancelled",
      shouldFinalize: false,
    };
  }

  if (tx === "refund" || tx === "partial_refund") {
    return {
      paymentStatus: "refunded",
      orderStatus: "cancelled",
      shouldFinalize: false,
    };
  }

  if (tx === "cancel" || tx === "deny" || tx === "failure") {
    return {
      paymentStatus: "failed",
      orderStatus: "cancelled",
      shouldFinalize: false,
    };
  }

  return {
    paymentStatus: "pending",
    orderStatus: "pending_payment",
    shouldFinalize: false,
  };
}
