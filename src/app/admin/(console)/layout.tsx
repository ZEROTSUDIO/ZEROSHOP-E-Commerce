import type { ReactNode } from "react";
import { requireAdminAccess } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminConsoleLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { isDemo, user } = await requireAdminAccess();
  const admin = createAdminClient();

  const [ordersRes, lowStockRes, dropRes] = await Promise.all([
    admin
      .from("orders")
      .select("id", { count: "exact", head: true })
      .in("status", ["pending_payment", "paid", "processing"]),
    admin
      .from("product_variants")
      .select("id", { count: "exact", head: true })
      .lte("stock_on_hand", 5),
    admin
      .from("drops")
      .select("name")
      .eq("status", "live")
      .order("id", { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);

  const activeOrdersCount = ordersRes.count ?? 0;
  const lowStockCount = lowStockRes.count ?? 0;
  const liveDropLabel = dropRes.data?.name
    ? dropRes.data.name.split("//")[0].trim()
    : "DROP 01";

  return (
    <AdminShell
      user={user}
      isDemo={isDemo}
      activeOrdersCount={activeOrdersCount}
      lowStockCount={lowStockCount}
      liveDropLabel={liveDropLabel}
    >
      {children}
    </AdminShell>
  );
}
