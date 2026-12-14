import Link from "next/link";
import { requireAdminAccess } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { Badge } from "@/components/ui/Badge";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPlaceholderPage() {
  const { isDemo, user } = await requireAdminAccess();
  const admin = createAdminClient();

  const [productsRes, ordersRes, promosRes, dropsRes] = await Promise.all([
    admin.from("products").select("id", { count: "exact", head: true }),
    admin.from("orders").select("id", { count: "exact", head: true }),
    admin.from("promos").select("id", { count: "exact", head: true }),
    admin.from("drops").select("id", { count: "exact", head: true }),
  ]);

  return (
    <div className="space-y-6">
      <div className="border-2 border-ink bg-paper p-6 sm:p-8 zs-shadow-md space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="lilac">M4.1 // AUTH &amp; SHELL READY</Badge>
          <Badge tone={isDemo ? "low_stock" : "success"}>
            {isDemo ? "DEMO MODE ACTIVE" : `SIGNED IN AS ${user.email}`}
          </Badge>
        </div>

        <h1 className="font-display text-4xl sm:text-5xl uppercase tracking-wide text-ink leading-none">
          STORE OVERVIEW
        </h1>

        <p className="font-body text-sm text-ink-soft max-w-2xl">
          Admin Auth Guard, Supabase SSR middleware, <code>/admin/login</code>,
          and the 248px Operations Shell are live. Next up in{" "}
          <strong className="text-ink">M4.2</strong>: 4 KPI cards, 7-day Revenue
          chart, Top Selling Merch, Recent Orders, and Low Stock Alerts.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
          {[
            { label: "PRODUCTS", count: productsRes.count ?? 0 },
            { label: "ORDERS", count: ordersRes.count ?? 0 },
            { label: "DROPS", count: dropsRes.count ?? 0 },
            { label: "PROMOS", count: promosRes.count ?? 0 },
          ].map((stat) => (
            <div
              key={stat.label}
              className="border-2 border-ink bg-paper-dim p-4"
            >
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-soft">
                {stat.label}
              </p>
              <p className="font-display text-3xl text-ink mt-1 tabular-nums">
                {stat.count}
              </p>
            </div>
          ))}
        </div>

        <div className="pt-2 flex flex-wrap gap-3">
          <Link
            href="/admin/login"
            className="inline-flex items-center px-4 py-2.5 bg-paper text-ink border-2 border-ink font-mono text-xs font-bold uppercase tracking-wider zs-shadow-sm hover:bg-lilac transition-colors"
          >
            TEST /ADMIN/LOGIN
          </Link>
          <Link
            href="/"
            className="inline-flex items-center px-4 py-2.5 bg-obsidian text-paper border-2 border-ink font-mono text-xs font-bold uppercase tracking-wider hover:bg-violet transition-colors"
          >
            VIEW STOREFRONT &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}
