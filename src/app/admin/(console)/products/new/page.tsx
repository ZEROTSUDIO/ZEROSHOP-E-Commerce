import type { Metadata } from "next";
import { requireAdminAccess } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Drop } from "@/types/database";
import { ProductEditorClient } from "@/components/admin/ProductEditorClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "New Product — ZEROSHOP OPS",
};

export default async function AdminNewProductPage() {
  await requireAdminAccess();
  const admin = createAdminClient();

  const { data } = await admin
    .from("drops")
    .select("*")
    .order("id", { ascending: true });

  const drops = (data ?? []) as Drop[];

  return <ProductEditorClient mode="create" drops={drops} />;
}
