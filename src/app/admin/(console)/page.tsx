import type { Metadata } from "next";
import { requireAdminAccess } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import type { OrderWithItems, ProductWithVariants } from "@/types/database";
import { AdminOverviewClient } from "@/components/admin/AdminOverviewClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Overview — ZEROSHOP OPS",
  description: "Live store KPIs, 7-day revenue, top selling merch, and alerts.",
};

export default async function AdminOverviewPage() {
  await requireAdminAccess();
  const admin = createAdminClient();

  const [ordersRes, productsRes, dropRes] = await Promise.all([
    admin
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false })
      .limit(200),
    admin
      .from("products")
      .select("*, product_variants(*)")
      .order("id", { ascending: true }),
    admin
      .from("drops")
      .select("name")
      .eq("status", "live")
      .order("id", { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);

  const orders = (ordersRes.data ?? []) as OrderWithItems[];
  const products = (productsRes.data ?? []) as ProductWithVariants[];
  const liveDropName =
    dropRes.data?.name ?? "DROP 01 // AUTUMN-WINTER CAPSULE";

  return (
    <AdminOverviewClient
      orders={orders}
      products={products}
      liveDropName={liveDropName}
    />
  );
}
