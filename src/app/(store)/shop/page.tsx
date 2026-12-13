import { Suspense } from "react";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import type { ProductWithVariants } from "@/types/database";
import { ShopCatalog } from "@/components/store/ShopCatalog";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop All Merch — ZEROSHOP",
  description:
    "Browse heavyweight studio tees, boxy fleece hoodies, oversized desk mousepads, and metal keychains.",
};

export default async function ShopPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("*, product_variants(*)")
    .eq("status", "active")
    .order("id", { ascending: true });

  const products = (data ?? []) as ProductWithVariants[];

  return (
    <Suspense
      fallback={
        <div className="max-w-[1280px] mx-auto px-6 py-16 font-mono text-xs uppercase text-ink-soft">
          LOADING CATALOG...
        </div>
      }
    >
      <ShopCatalog products={products} />
    </Suspense>
  );
}
