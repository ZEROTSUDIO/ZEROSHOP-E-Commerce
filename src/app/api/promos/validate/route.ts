import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/format";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      code?: string;
      subtotalCents?: number;
    };

    const rawCode = (body.code ?? "").trim().toUpperCase();
    const subtotalCents = Math.max(0, Number(body.subtotalCents) || 0);

    if (!rawCode) {
      return NextResponse.json(
        { valid: false, error: "Please enter a promo code." },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { data: promo, error } = await supabase
      .from("promos")
      .select("*")
      .ilike("code", rawCode)
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { valid: false, error: "Unable to validate promo code right now." },
        { status: 500 }
      );
    }

    if (!promo || promo.status !== "active") {
      return NextResponse.json(
        { valid: false, error: `Invalid or inactive promo code "${rawCode}".` },
        { status: 404 }
      );
    }

    if (promo.expires_at && new Date(promo.expires_at).getTime() < Date.now()) {
      return NextResponse.json(
        { valid: false, error: `Promo code "${promo.code}" has expired.` },
        { status: 400 }
      );
    }

    if (promo.max_uses !== null && promo.uses_count >= promo.max_uses) {
      return NextResponse.json(
        { valid: false, error: `Promo code "${promo.code}" has reached its usage limit.` },
        { status: 400 }
      );
    }

    if (subtotalCents < promo.min_order_cents) {
      return NextResponse.json(
        {
          valid: false,
          error: `${promo.code} requires a minimum order of ${formatMoney(
            promo.min_order_cents
          )}.`,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      valid: true,
      promo: {
        code: promo.code,
        description: promo.description,
        discountType: promo.discount_type,
        discountValue: promo.discount_value,
        minOrderCents: promo.min_order_cents,
      },
    });
  } catch {
    return NextResponse.json(
      { valid: false, error: "Malformed request payload." },
      { status: 400 }
    );
  }
}
