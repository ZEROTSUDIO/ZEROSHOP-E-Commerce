import { Suspense } from "react";
import type { Metadata } from "next";
import { requireAdminAccess } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ProductWithVariants } from "@/types/database";
import { AdminProductsClient } from "@/components/admin/AdminProductsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Products Catalog — ZEROSHOP OPS",
  description: "Manage ZeroShop catalog pricing, variants, status, and inventory.",
};

export default async function AdminProductsPage() {
  await requireAdminAccess();
  const admin = createAdminClient();

  const { data } = await admin
    .from("products")
    .select("*, product_variants(*)")
    .order("id", { ascending: true });

  const products = (data ?? []) as ProductWithVariants[];

  return (
    <Suspense
      fallback={
        <div className="font-mono text-xs uppercase text-ink-soft py-12">
          LOADING PRODUCTS CATALOG...
        </div>
      }
    >
      <AdminProductsClient products={products} />
    </Suspense>
  );
}
