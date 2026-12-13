import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Product, ProductVariant, ShippingMethod } from "@/types/database";
import { centsToMidtransIdr } from "@/lib/format";
import { calculateOrderPricing, type PromoLike } from "@/lib/pricing";
import {
  createMidtransSnapTransaction,
  type MidtransSnapItemDetail,
} from "@/lib/midtrans";

interface CheckoutRequestItem {
  productId: number;
  variantId: number;
  quantity: number;
}

interface CheckoutRequestBody {
  email?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  subscribeNewsletter?: boolean;
  shippingAddress?: {
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    postal_code?: string;
    country?: string;
  };
  shippingMethod?: ShippingMethod;
  promoCode?: string | null;
  items?: CheckoutRequestItem[];
}

function generateOrderNumber(): string {
  const rand = Math.floor(10000 + Math.random() * 89999);
  return `ZS-${rand}`;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CheckoutRequestBody;

    const email = (body.email ?? "").trim().toLowerCase();
    const firstName = (body.firstName ?? "").trim();
    const lastName = (body.lastName ?? "").trim();
    const customerName = `${firstName} ${lastName}`.trim();
    const phone = (body.phone ?? "").trim();
    const shippingMethod: ShippingMethod =
      body.shippingMethod === "express" ? "express" : "standard";
    const reqItems = Array.isArray(body.items) ? body.items : [];

    const addr = body.shippingAddress ?? {};
    const line1 = (addr.line1 ?? "").trim();
    const city = (addr.city ?? "").trim();
    const state = (addr.state ?? "").trim();
    const postalCode = (addr.postal_code ?? "").trim();
    const country = (addr.country ?? "Indonesia").trim();

    if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }
    if (!firstName || !line1 || !city || !postalCode) {
      return NextResponse.json(
        { error: "Please complete all required shipping address fields." },
        { status: 400 }
      );
    }
    if (reqItems.length === 0) {
      return NextResponse.json(
        { error: "Your cart is empty." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // Check optional signed-in user ID
    let userId: string | null = null;
    try {
      const serverSupabase = await createClient();
      const { data: userData } = await serverSupabase.auth.getUser();
      userId = userData.user?.id ?? null;
    } catch {
      userId = null;
    }

    // Fetch live products & variants from DB (never trust client-submitted prices)
    const productIds = Array.from(new Set(reqItems.map((i) => i.productId)));
    const variantIds = Array.from(new Set(reqItems.map((i) => i.variantId)));

    const [productsRes, variantsRes] = await Promise.all([
      admin
        .from("products")
        .select("*")
        .in("id", productIds)
        .eq("status", "active"),
      admin.from("product_variants").select("*").in("id", variantIds),
    ]);

    if (productsRes.error || variantsRes.error) {
      return NextResponse.json(
        { error: "Failed to verify catalog inventory." },
        { status: 500 }
      );
    }

    const productMap = new Map<number, Product>(
      (productsRes.data ?? []).map((p) => [p.id, p])
    );
    const variantMap = new Map<number, ProductVariant>(
      (variantsRes.data ?? []).map((v) => [v.id, v])
    );

    const validatedItems: Array<{
      product: Product;
      variant: ProductVariant;
      quantity: number;
    }> = [];

    for (const item of reqItems) {
      const qty = Math.floor(Number(item.quantity) || 0);
      if (qty <= 0) {
        return NextResponse.json(
          { error: "Invalid item quantity." },
          { status: 400 }
        );
      }

      const product = productMap.get(item.productId);
      const variant = variantMap.get(item.variantId);

      if (!product || !variant || variant.product_id !== product.id) {
        return NextResponse.json(
          { error: "One or more items in your cart are no longer available." },
          { status: 400 }
        );
      }

      if (variant.stock_on_hand < qty) {
        return NextResponse.json(
          {
            error: `Insufficient stock for ${product.name} (${variant.variant_label}). Only ${variant.stock_on_hand} left.`,
          },
          { status: 409 }
        );
      }

      validatedItems.push({ product, variant, quantity: qty });
    }

    const subtotalCents = validatedItems.reduce(
      (sum, item) => sum + item.product.price_cents * item.quantity,
      0
    );

    // Server-side promo validation
    let appliedPromo: PromoLike | null = null;
    const rawPromo = (body.promoCode ?? "").trim().toUpperCase();
    if (rawPromo) {
      const { data: promoRow } = await admin
        .from("promos")
        .select("*")
        .ilike("code", rawPromo)
        .eq("status", "active")
        .maybeSingle();

      if (promoRow) {
        const notExpired =
          !promoRow.expires_at ||
          new Date(promoRow.expires_at).getTime() >= Date.now();
        const underLimit =
          promoRow.max_uses === null || promoRow.uses_count < promoRow.max_uses;

        if (notExpired && underLimit && subtotalCents >= promoRow.min_order_cents) {
          appliedPromo = {
            code: promoRow.code,
            description: promoRow.description,
            discountType: promoRow.discount_type,
            discountValue: promoRow.discount_value,
            minOrderCents: promoRow.min_order_cents,
          };
        }
      }
    }

    const pricing = calculateOrderPricing({
      subtotalCents,
      shippingMethod,
      promo: appliedPromo,
    });

    const orderSlug = generateOrderNumber();
    const orderCode = `#${orderSlug}`;
    const midtransOrderId = `${orderSlug}-${Date.now().toString().slice(-6)}`;

    // Build Midtrans item_details in whole IDR
    const snapItems: MidtransSnapItemDetail[] = validatedItems.map((item) => ({
      id: item.variant.sku,
      name: `${item.product.name} (${item.variant.size})`,
      price: centsToMidtransIdr(item.product.price_cents),
      quantity: item.quantity,
    }));

    if (pricing.shippingCents > 0) {
      snapItems.push({
        id: shippingMethod === "express" ? "SHIP-EXPRESS" : "SHIP-STANDARD",
        name:
          shippingMethod === "express"
            ? "Express Courier Shipping"
            : "Standard Shipping",
        price: centsToMidtransIdr(pricing.shippingCents),
        quantity: 1,
      });
    }

    if (pricing.discountCents > 0 && appliedPromo) {
      snapItems.push({
        id: `PROMO-${appliedPromo.code}`,
        name: `Promo Discount (${appliedPromo.code})`,
        price: -centsToMidtransIdr(pricing.discountCents),
        quantity: 1,
      });
    }

    const origin = request.headers.get("origin") ?? "";
    const finishUrl = origin ? `${origin}/orders/${orderSlug}` : undefined;

    // 1. Request Midtrans Sandbox Snap token
    const snap = await createMidtransSnapTransaction({
      midtransOrderId,
      grossAmountIdr: pricing.midtransGrossAmountIdr,
      customerName,
      email,
      phone,
      itemDetails: snapItems,
      finishUrl,
    });

    // 2. Persist pending_payment order in Supabase
    const { data: orderRow, error: orderErr } = await admin
      .from("orders")
      .insert({
        order_code: orderCode,
        user_id: userId,
        email,
        customer_name: customerName,
        phone: phone || null,
        shipping_address: {
          line1,
          line2: (addr.line2 ?? "").trim() || undefined,
          city,
          state,
          postal_code: postalCode,
          country,
        },
        shipping_method: shippingMethod,
        shipping_cents: pricing.shippingCents,
        subtotal_cents: pricing.subtotalCents,
        discount_cents: pricing.discountCents,
        promo_code: pricing.promoEligible ? appliedPromo?.code ?? null : null,
        total_cents: pricing.totalCents,
        payment_method: "midtrans_snap",
        payment_status: "pending",
        midtrans_order_id: midtransOrderId,
        midtrans_snap_token: snap.token,
        midtrans_gross_amount_idr: pricing.midtransGrossAmountIdr,
        stock_deducted: false,
        status: "pending_payment",
      })
      .select("id, order_code")
      .single();

    if (orderErr || !orderRow) {
      return NextResponse.json(
        { error: "Failed to create order record." },
        { status: 500 }
      );
    }

    // 3. Persist order_items
    const { error: itemsErr } = await admin.from("order_items").insert(
      validatedItems.map((item) => ({
        order_id: orderRow.id,
        product_id: item.product.id,
        variant_id: item.variant.id,
        title: item.product.name,
        variant_label: item.variant.variant_label,
        unit_price_cents: item.product.price_cents,
        quantity: item.quantity,
      }))
    );

    if (itemsErr) {
      return NextResponse.json(
        { error: "Failed to save order line items." },
        { status: 500 }
      );
    }

    // 4. Optional newsletter opt-in
    if (body.subscribeNewsletter) {
      await admin
        .from("newsletter_subscribers")
        .upsert({ email }, { onConflict: "email", ignoreDuplicates: true });
    }

    return NextResponse.json({
      orderCode: orderRow.order_code,
      orderSlug,
      midtransOrderId,
      snapToken: snap.token,
      redirectUrl: snap.redirect_url,
      totalCents: pricing.totalCents,
      grossAmountIdr: pricing.midtransGrossAmountIdr,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Checkout failed. Please try again.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
