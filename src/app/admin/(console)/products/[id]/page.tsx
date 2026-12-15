import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdminAccess } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Drop, ProductWithVariants } from "@/types/database";
import { ProductEditorClient } from "@/components/admin/ProductEditorClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Edit Product — ZEROSHOP OPS",
};

interface EditProductPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminEditProductPage({
  params,
}: EditProductPageProps) {
  await requireAdminAccess();
  const { id } = await params;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) {
    notFound();
  }

  const admin = createAdminClient();
  const [productRes, dropsRes] = await Promise.all([
    admin
      .from("products")
      .select("*, product_variants(*)")
      .eq("id", productId)
      .maybeSingle(),
    admin.from("drops").select("*").order("id", { ascending: true }),
  ]);

  if (!productRes.data) {
    notFound();
  }

  return (
    <ProductEditorClient
      mode="edit"
      product={productRes.data as ProductWithVariants}
      drops={(dropsRes.data ?? []) as Drop[]}
    />
  );
}
