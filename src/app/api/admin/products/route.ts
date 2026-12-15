import { NextResponse } from "next/server";
import { assertAdminApiAccess } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import type {
  ProductBadge,
  ProductCategory,
  ProductStatus,
} from "@/types/database";

export interface AdminVariantInput {
  id?: number;
  sku: string;
  color_name: string;
  color_hex: string;
  size: string;
  variant_label?: string;
  stock_on_hand: number;
}

export interface AdminProductPayload {
  name?: string;
  slug?: string;
  sku?: string;
  category?: ProductCategory;
  description?: string;
  details?: string[];
  price_cents?: number;
  compare_at_cents?: number | null;
  status?: ProductStatus;
  badge?: ProductBadge | null;
  featured?: boolean;
  drop_id?: number | null;
  tags?: string[];
  image_urls?: string[];
  variants?: AdminVariantInput[];
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export async function POST(request: Request) {
  const auth = await assertAdminApiAccess();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = (await request.json()) as AdminProductPayload;
    const name = (body.name ?? "").trim();
    const sku = (body.sku ?? "").trim().toUpperCase();
    const slug = slugify((body.slug ?? "").trim() || name);
    const category = body.category ?? "tees";
    const priceCents = Math.max(0, Math.round(Number(body.price_cents) || 0));
    const compareAtCents =
      body.compare_at_cents !== null &&
      body.compare_at_cents !== undefined &&
      Number(body.compare_at_cents) > 0
        ? Math.round(Number(body.compare_at_cents))
        : null;

    if (!name || !sku || !slug) {
      return NextResponse.json(
        { error: "Product title, SKU, and slug are required." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data: product, error: prodErr } = await admin
      .from("products")
      .insert({
        name,
        slug,
        sku,
        category,
        description: (body.description ?? "").trim(),
        details: Array.isArray(body.details)
          ? body.details.map((d) => d.trim()).filter(Boolean)
          : [],
        price_cents: priceCents,
        compare_at_cents: compareAtCents,
        status: body.status ?? "active",
        badge: body.badge ?? null,
        featured: Boolean(body.featured),
        drop_id: body.drop_id ?? null,
        tags: Array.isArray(body.tags)
          ? body.tags.map((t) => t.trim().toLowerCase()).filter(Boolean)
          : [],
        image_urls: Array.isArray(body.image_urls)
          ? body.image_urls.map((u) => u.trim()).filter(Boolean)
          : [],
      })
      .select("*")
      .single();

    if (prodErr || !product) {
      return NextResponse.json(
        { error: prodErr?.message ?? "Failed to create product." },
        { status: 400 }
      );
    }

    const variantsInput = Array.isArray(body.variants) ? body.variants : [];
    if (variantsInput.length > 0) {
      const variantRows = variantsInput.map((v, idx) => {
        const size = (v.size || "One Size").trim();
        const colorName = (v.color_name || "Midnight Ink").trim();
        const colorHex = (v.color_hex || "#0A090D").trim();
        const varSku =
          (v.sku || `${sku}-${size.toUpperCase()}-${idx + 1}`)
            .trim()
            .toUpperCase();
        return {
          product_id: product.id,
          sku: varSku,
          color_name: colorName,
          color_hex: colorHex,
          size,
          variant_label: (v.variant_label || `${colorName} / ${size}`).trim(),
          stock_on_hand: Math.max(0, Math.floor(Number(v.stock_on_hand) || 0)),
        };
      });

      const { error: varErr } = await admin
        .from("product_variants")
        .insert(variantRows);

      if (varErr) {
        return NextResponse.json(
          {
            error: `Product created, but saving variants failed: ${varErr.message}`,
            product,
          },
          { status: 400 }
        );
      }
    }

    return NextResponse.json({ product }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid product request payload." },
      { status: 400 }
    );
  }
}
