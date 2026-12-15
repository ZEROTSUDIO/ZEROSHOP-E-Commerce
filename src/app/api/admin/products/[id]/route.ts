import { NextResponse } from "next/server";
import { assertAdminApiAccess } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/types/database";
import type { AdminProductPayload } from "@/app/api/admin/products/route";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await assertAdminApiAccess();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) {
    return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  }

  try {
    const body = (await request.json()) as AdminProductPayload;
    const admin = createAdminClient();

    const updatePayload: Database["public"]["Tables"]["products"]["Update"] = {};
    if (body.name !== undefined) updatePayload.name = body.name.trim();
    if (body.slug !== undefined) updatePayload.slug = slugify(body.slug);
    if (body.sku !== undefined)
      updatePayload.sku = body.sku.trim().toUpperCase();
    if (body.category !== undefined) updatePayload.category = body.category;
    if (body.description !== undefined)
      updatePayload.description = body.description.trim();
    if (body.details !== undefined) {
      updatePayload.details = body.details.map((d) => d.trim()).filter(Boolean);
    }
    if (body.price_cents !== undefined) {
      updatePayload.price_cents = Math.max(
        0,
        Math.round(Number(body.price_cents) || 0)
      );
    }
    if (body.compare_at_cents !== undefined) {
      updatePayload.compare_at_cents =
        body.compare_at_cents && Number(body.compare_at_cents) > 0
          ? Math.round(Number(body.compare_at_cents))
          : null;
    }
    if (body.status !== undefined) updatePayload.status = body.status;
    if (body.badge !== undefined) updatePayload.badge = body.badge;
    if (body.featured !== undefined) updatePayload.featured = Boolean(body.featured);
    if (body.drop_id !== undefined) updatePayload.drop_id = body.drop_id;
    if (body.tags !== undefined) {
      updatePayload.tags = body.tags
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);
    }
    if (body.image_urls !== undefined) {
      updatePayload.image_urls = body.image_urls
        .map((u) => u.trim())
        .filter(Boolean);
    }

    const { data: product, error: prodErr } = await admin
      .from("products")
      .update(updatePayload)
      .eq("id", productId)
      .select("*")
      .single();

    if (prodErr || !product) {
      return NextResponse.json(
        { error: prodErr?.message ?? "Failed to update product." },
        { status: 400 }
      );
    }

    // Reconcile variants if provided
    if (Array.isArray(body.variants)) {
      const { data: existingVariants } = await admin
        .from("product_variants")
        .select("id")
        .eq("product_id", productId);

      const existingIds = new Set((existingVariants ?? []).map((v) => v.id));
      const keptIds = new Set<number>();

      for (const v of body.variants) {
        const size = (v.size || "One Size").trim();
        const colorName = (v.color_name || "Midnight Ink").trim();
        const colorHex = (v.color_hex || "#0A090D").trim();
        const varSku = (v.sku || `${product.sku}-${size}`).trim().toUpperCase();
        const label = (v.variant_label || `${colorName} / ${size}`).trim();
        const stock = Math.max(0, Math.floor(Number(v.stock_on_hand) || 0));

        if (v.id && existingIds.has(v.id)) {
          keptIds.add(v.id);
          const { error: uErr } = await admin
            .from("product_variants")
            .update({
              sku: varSku,
              color_name: colorName,
              color_hex: colorHex,
              size,
              variant_label: label,
              stock_on_hand: stock,
            })
            .eq("id", v.id)
            .eq("product_id", productId);
          if (uErr) {
            return NextResponse.json({ error: uErr.message }, { status: 400 });
          }
        } else {
          const { error: iErr } = await admin.from("product_variants").insert({
            product_id: productId,
            sku: varSku,
            color_name: colorName,
            color_hex: colorHex,
            size,
            variant_label: label,
            stock_on_hand: stock,
          });
          if (iErr) {
            return NextResponse.json({ error: iErr.message }, { status: 400 });
          }
        }
      }

      // Delete variants removed by the operator
      const toDelete = Array.from(existingIds).filter((vid) => !keptIds.has(vid));
      if (toDelete.length > 0) {
        await admin
          .from("product_variants")
          .delete()
          .in("id", toDelete)
          .eq("product_id", productId);
      }
    }

    return NextResponse.json({ product });
  } catch {
    return NextResponse.json(
      { error: "Invalid update request payload." },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await assertAdminApiAccess();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) {
    return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error } = await admin.from("products").delete().eq("id", productId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ deleted: true, id: productId });
}
