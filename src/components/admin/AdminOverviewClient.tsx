"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type {
  OrderWithItems,
  ProductCategory,
  ProductWithVariants,
} from "@/types/database";
import { cn, formatCategoryLabel, formatMoney } from "@/lib/format";
import { ProductArtwork } from "@/components/ui/ProductArtwork";
import { OrderStatusPill } from "@/components/admin/OrderStatusPill";

interface AdminOverviewClientProps {
  orders: OrderWithItems[];
  products: ProductWithVariants[];
  liveDropName: string;
}

type DateRangeKey = "7d" | "30d" | "all";

interface ChartBucket {
  key: string;
  label: string;
  fullDate: string;
  revenueCents: number;
  orderCount: number;
}

const DAY_NAMES = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

function formatCompactDollars(cents: number): string {
  const dollars = cents / 100;
  if (dollars >= 1000) return `$${(dollars / 1000).toFixed(1)}k`;
  return `$${Math.round(dollars)}`;
}

export function AdminOverviewClient({
  orders,
  products,
  liveDropName,
}: AdminOverviewClientProps) {
  const [range, setRange] = useState<DateRangeKey>("30d");
  const [chartWindow, setChartWindow] = useState<"7d" | "30d">("7d");
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const productById = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  // Filter orders by selected KPI range
  const rangedOrders = useMemo(() => {
    if (range === "all") return orders;
    const days = range === "7d" ? 7 : 30;
    const cutoff = Date.now() - days * 86400 * 1000;
    return orders.filter((o) => new Date(o.created_at).getTime() >= cutoff);
  }, [orders, range]);

  const paidOrders = useMemo(
    () =>
      rangedOrders.filter(
        (o) => o.payment_status === "paid" && o.status !== "cancelled"
      ),
    [rangedOrders]
  );

  const totalRevenueCents = useMemo(
    () => paidOrders.reduce((sum, o) => sum + o.total_cents, 0),
    [paidOrders]
  );

  const avgOrderValueCents =
    paidOrders.length > 0
      ? Math.round(totalRevenueCents / paidOrders.length)
      : 0;

  const pendingOrdersCount = rangedOrders.filter(
    (o) => o.status === "pending_payment"
  ).length;
  const fulfilledCount = rangedOrders.filter(
    (o) => o.status === "shipped" || o.status === "delivered"
  ).length;

  // Build Low Stock Alerts (grouped sensibly so sold-out products don't spam 6 rows)
  const lowStockAlerts = useMemo(() => {
    const alerts: Array<{
      id: string;
      productId: number;
      title: string;
      subtitle: string;
      stock: number;
      soldOut: boolean;
    }> = [];

    for (const p of products) {
      const variants = p.product_variants ?? [];
      const totalStock = variants.reduce((s, v) => s + v.stock_on_hand, 0);

      if (variants.length > 0 && totalStock === 0) {
        alerts.push({
          id: `prod-${p.id}`,
          productId: p.id,
          title: p.name,
          subtitle: `0 LEFT · ${p.sku} · ALL SIZES OUT`,
          stock: 0,
          soldOut: true,
        });
        continue;
      }

      for (const v of variants) {
        if (v.stock_on_hand <= 5) {
          alerts.push({
            id: `var-${v.id}`,
            productId: p.id,
            title:
              v.size === "One Size" ? p.name : `${p.name} (${v.size})`,
            subtitle: `${v.stock_on_hand} LEFT · ${v.sku}`,
            stock: v.stock_on_hand,
            soldOut: v.stock_on_hand === 0,
          });
        }
      }
    }

    alerts.sort((a, b) => a.stock - b.stock);
    return alerts;
  }, [products]);

  const soldOutAlertsCount = lowStockAlerts.filter((a) => a.soldOut).length;
  const lowOnlyAlertsCount = lowStockAlerts.length - soldOutAlertsCount;

  // Build Revenue Chart Buckets (7 daily buckets for 7D, or 6 x 5-day buckets for 30D)
  const chartBuckets = useMemo<ChartBucket[]>(() => {
    const now = new Date();
    const paidAll = orders.filter(
      (o) => o.payment_status === "paid" && o.status !== "cancelled"
    );

    if (chartWindow === "7d") {
      const buckets: ChartBucket[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() - i);
        const start = d.getTime();
        const end = start + 86400 * 1000;

        const dayOrders = paidAll.filter((o) => {
          const ts = new Date(o.created_at).getTime();
          return ts >= start && ts < end;
        });

        buckets.push({
          key: d.toISOString().slice(0, 10),
          label: DAY_NAMES[d.getDay()],
          fullDate: d.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          }),
          revenueCents: dayOrders.reduce((s, o) => s + o.total_cents, 0),
          orderCount: dayOrders.length,
        });
      }
      return buckets;
    }

    // 30D: 6 rolling 5-day buckets
    const buckets: ChartBucket[] = [];
    for (let i = 5; i >= 0; i--) {
      const endD = new Date(now);
      endD.setHours(23, 59, 59, 999);
      endD.setDate(endD.getDate() - i * 5);

      const startD = new Date(endD);
      startD.setHours(0, 0, 0, 0);
      startD.setDate(startD.getDate() - 4);

      const start = startD.getTime();
      const end = endD.getTime();

      const sliceOrders = paidAll.filter((o) => {
        const ts = new Date(o.created_at).getTime();
        return ts >= start && ts <= end;
      });

      buckets.push({
        key: `${startD.toISOString().slice(5, 10)}`,
        label: startD.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        fullDate: `${startD.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        })} – ${endD.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        })}`,
        revenueCents: sliceOrders.reduce((s, o) => s + o.total_cents, 0),
        orderCount: sliceOrders.length,
      });
    }
    return buckets;
  }, [orders, chartWindow]);

  const chartGrossCents = chartBuckets.reduce((s, b) => s + b.revenueCents, 0);
  const peakBucket = chartBuckets.reduce<ChartBucket | null>(
    (best, cur) => (!best || cur.revenueCents > best.revenueCents ? cur : best),
    null
  );
  const maxBarCents = Math.max(peakBucket?.revenueCents ?? 0, 10000); // min $100 axis

  // Top Selling Merch aggregated from paid order_items
  const topMerch = useMemo(() => {
    const map = new Map<
      string,
      {
        productId: number | null;
        title: string;
        category: ProductCategory;
        colorHex: string;
        unitsSold: number;
        revenueCents: number;
      }
    >();

    for (const o of paidOrders) {
      for (const item of o.order_items ?? []) {
        const key = item.product_id ? `id:${item.product_id}` : item.title;
        const prod = item.product_id ? productById.get(item.product_id) : null;
        const existing = map.get(key);
        const lineRev = item.unit_price_cents * item.quantity;
        if (existing) {
          existing.unitsSold += item.quantity;
          existing.revenueCents += lineRev;
        } else {
          map.set(key, {
            productId: item.product_id,
            title: prod?.name ?? item.title,
            category: prod?.category ?? "tees",
            colorHex: prod?.product_variants?.[0]?.color_hex ?? "#0A090D",
            unitsSold: item.quantity,
            revenueCents: lineRev,
          });
        }
      }
    }

    return Array.from(map.values())
      .sort((a, b) => b.revenueCents - a.revenueCents)
      .slice(0, 4);
  }, [paidOrders, productById]);

  const recentOrders = orders.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* ==================================================================
          HEADER ROW
         ================================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-4xl sm:text-5xl uppercase tracking-wide text-ink leading-none">
            STORE OVERVIEW
          </h1>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-ink-soft">
            LIVE METRICS · {liveDropName} ACTIVE
          </p>
        </div>

        <div className="relative self-start sm:self-auto">
          <select
            aria-label="Metrics date range"
            value={range}
            onChange={(e) => setRange(e.target.value as DateRangeKey)}
            className="h-10 pl-3.5 pr-9 border-2 border-ink bg-paper font-mono text-xs font-bold uppercase tracking-wider text-ink appearance-none cursor-pointer focus:outline-none focus:border-violet"
          >
            <option value="7d">RANGE: LAST 7 DAYS</option>
            <option value="30d">RANGE: LAST 30 DAYS</option>
            <option value="all">RANGE: ALL TIME</option>
          </select>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs font-bold"
          >
            ▾
          </span>
        </div>
      </div>

      {/* ==================================================================
          4 KPI CARDS
         ================================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {/* KPI 1: Total Revenue */}
        <div className="bg-paper border-2 border-ink zs-shadow-sm p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink-soft">
              TOTAL REVENUE
            </span>
            <span className="px-2 py-0.5 bg-success text-paper border-2 border-ink font-mono text-[10px] font-bold uppercase">
              PAID
            </span>
          </div>
          <p className="font-display text-4xl uppercase tracking-wide text-ink leading-none tabular-nums">
            {formatMoney(totalRevenueCents)}
          </p>
          <p className="font-body text-xs text-ink-soft">
            From {paidOrders.length} settled Midtrans{" "}
            {paidOrders.length === 1 ? "order" : "orders"}
          </p>
        </div>

        {/* KPI 2: Orders */}
        <div className="bg-paper border-2 border-ink zs-shadow-sm p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink-soft">
              ORDERS
            </span>
            <span className="px-2 py-0.5 bg-violet text-paper border-2 border-ink font-mono text-[10px] font-bold uppercase">
              {fulfilledCount} SHIPPED
            </span>
          </div>
          <p className="font-display text-4xl uppercase tracking-wide text-ink leading-none tabular-nums">
            {rangedOrders.length}
          </p>
          <p className="font-body text-xs text-ink-soft">
            {paidOrders.length} paid · {pendingOrdersCount} pending payment
          </p>
        </div>

        {/* KPI 3: Avg Order Value */}
        <div className="bg-paper border-2 border-ink zs-shadow-sm p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink-soft">
              AVG ORDER VALUE
            </span>
            <span className="px-2 py-0.5 bg-lilac text-ink border-2 border-ink font-mono text-[10px] font-bold uppercase">
              USD
            </span>
          </div>
          <p className="font-display text-4xl uppercase tracking-wide text-ink leading-none tabular-nums">
            {formatMoney(avgOrderValueCents)}
          </p>
          <p className="font-body text-xs text-ink-soft">
            Across settled storefront orders
          </p>
        </div>

        {/* KPI 4: Low Stock SKUs */}
        <Link
          href="/admin/drops"
          className="block bg-paper border-2 border-ink zs-shadow-sm p-5 space-y-3 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#0A090D] transition-all"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink-soft">
              LOW STOCK SKUS
            </span>
            <span
              className={cn(
                "px-2 py-0.5 border-2 border-ink font-mono text-[10px] font-bold uppercase",
                lowStockAlerts.length > 0
                  ? "bg-warning text-ink"
                  : "bg-success text-paper"
              )}
            >
              {lowStockAlerts.length > 0 ? "ACTION" : "HEALTHY"}
            </span>
          </div>
          <p className="font-display text-4xl uppercase tracking-wide text-ink leading-none tabular-nums">
            {lowStockAlerts.length}
          </p>
          <p className="font-body text-xs text-ink-soft">
            {soldOutAlertsCount} sold out · {lowOnlyAlertsCount} low (&le;5)
          </p>
        </Link>
      </div>

      {/* ==================================================================
          MIDDLE ROW: REVENUE BAR CHART + TOP SELLING MERCH
         ================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: 7-Day / 30-Day Revenue Chart */}
        <section className="xl:col-span-8 bg-paper border-2 border-ink zs-shadow-md overflow-hidden">
          <div className="bg-obsidian text-paper px-5 py-3 border-b-2 border-ink flex items-center justify-between gap-3">
            <span className="font-mono text-xs font-bold uppercase tracking-wider">
              REVENUE // {chartWindow === "7d" ? "LAST 7 DAYS" : "LAST 30 DAYS"}
            </span>
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase">
              {(["7d", "30d"] as const).map((win) => (
                <button
                  key={win}
                  type="button"
                  onClick={() => setChartWindow(win)}
                  className={cn(
                    "px-2.5 py-1 border cursor-pointer transition-colors",
                    chartWindow === win
                      ? "bg-violet text-paper border-paper"
                      : "bg-midnight text-lavender/80 border-midnight-border hover:text-paper"
                  )}
                >
                  {win.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-6">
            {/* Gross + Peak Header */}
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <p className="font-mono text-base sm:text-lg font-bold uppercase tracking-tight text-ink tabular-nums">
                {formatMoney(chartGrossCents)} GROSS
                {peakBucket && peakBucket.revenueCents > 0 && (
                  <span className="text-ink-soft">
                    {" "}
                    · PEAK {peakBucket.label}{" "}
                    {formatMoney(peakBucket.revenueCents)}
                  </span>
                )}
              </p>
              <span className="font-mono text-[11px] font-bold uppercase text-success">
                {chartBuckets.reduce((s, b) => s + b.orderCount, 0)} PAID ORDERS
              </span>
            </div>

            {/* Bar Chart Area */}
            <div className="relative pt-8">
              {/* Background Y-Axis Reference Lines */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-8 bottom-8 flex flex-col justify-between"
              >
                {[maxBarCents, Math.round(maxBarCents / 2), 0].map(
                  (tick, idx) => (
                    <div key={idx} className="flex items-center gap-3">
                      <span className="w-10 text-right font-mono text-[10px] text-annot tabular-nums">
                        {formatCompactDollars(tick)}
                      </span>
                      <div className="flex-1 border-t border-dashed border-ink/15" />
                    </div>
                  )
                )}
              </div>

              {/* Bars */}
              <div className="relative z-10 pl-12 pr-2">
                <div className="h-[220px] flex items-end gap-2.5 sm:gap-4 border-b-2 border-ink pb-0">
                  {chartBuckets.map((bucket) => {
                    const isPeak =
                      peakBucket?.key === bucket.key && bucket.revenueCents > 0;
                    const heightPct =
                      bucket.revenueCents > 0
                        ? Math.max(
                            10,
                            Math.round((bucket.revenueCents / maxBarCents) * 100)
                          )
                        : 3;
                    const isHovered = hoveredKey === bucket.key;

                    return (
                      <div
                        key={bucket.key}
                        onMouseEnter={() => setHoveredKey(bucket.key)}
                        onMouseLeave={() => setHoveredKey(null)}
                        className="relative flex-1 h-full flex flex-col justify-end items-center group"
                      >
                        {/* Peak or Hover Floating Pill */}
                        {(isPeak || isHovered) && (
                          <span
                            className={cn(
                              "mb-1.5 px-2 py-0.5 border-2 border-ink font-mono text-[10px] font-bold tabular-nums whitespace-nowrap shadow-[2px_2px_0_#0A090D]",
                              isPeak
                                ? "bg-lilac text-ink"
                                : "bg-obsidian text-paper"
                            )}
                          >
                            {formatMoney(bucket.revenueCents)}
                          </span>
                        )}

                        <div
                          className={cn(
                            "w-full border-2 border-b-0 border-ink transition-all duration-200",
                            bucket.revenueCents === 0
                              ? "bg-paper-dim"
                              : isPeak
                              ? "bg-lilac"
                              : "bg-violet group-hover:bg-violet-deep"
                          )}
                          style={{ height: `${heightPct}%` }}
                          title={`${bucket.fullDate}: ${formatMoney(
                            bucket.revenueCents
                          )} (${bucket.orderCount} orders)`}
                        />
                      </div>
                    );
                  })}
                </div>

                {/* X-Axis Labels */}
                <div className="flex gap-2.5 sm:gap-4 pt-2.5">
                  {chartBuckets.map((bucket) => (
                    <div
                      key={bucket.key}
                      className="flex-1 text-center font-mono text-[10px] font-bold uppercase text-ink-soft truncate"
                    >
                      {bucket.label}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Right: Top Selling Merch */}
        <section className="xl:col-span-4 bg-paper border-2 border-ink zs-shadow-md overflow-hidden">
          <div className="bg-obsidian text-paper px-5 py-3 border-b-2 border-ink flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
            <span>TOP SELLING MERCH</span>
            <span className="text-lilac text-[10px]">UNITS / REV</span>
          </div>

          <div className="divide-y-2 divide-ink/15">
            {topMerch.length === 0 ? (
              <div className="p-6 text-center font-mono text-xs text-ink-soft">
                NO SETTLED MERCH SALES IN THIS RANGE.
              </div>
            ) : (
              topMerch.map((item) => {
                const rowContent = (
                  <div className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-paper-dim/60 transition-colors">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 border-2 border-ink shrink-0 overflow-hidden">
                        <ProductArtwork
                          category={item.category}
                          name={item.title}
                          colorHex={item.colorHex}
                          compact
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-body text-sm font-bold text-ink truncate">
                          {item.title}
                        </p>
                        <p className="font-mono text-[10px] font-bold uppercase text-ink-soft">
                          {formatCategoryLabel(item.category)} ·{" "}
                          {item.unitsSold} SOLD
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-sm font-bold text-ink tabular-nums shrink-0">
                      {formatMoney(item.revenueCents)}
                    </span>
                  </div>
                );

                return item.productId ? (
                  <Link
                    key={item.title}
                    href={`/admin/products/${item.productId}`}
                    className="block"
                  >
                    {rowContent}
                  </Link>
                ) : (
                  <div key={item.title}>{rowContent}</div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* ==================================================================
          BOTTOM ROW: RECENT ORDERS TABLE + LOW STOCK ALERTS
         ================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Recent Orders */}
        <section className="xl:col-span-8 bg-paper border-2 border-ink zs-shadow-md overflow-hidden">
          <div className="bg-obsidian text-paper px-5 py-3 border-b-2 border-ink flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
            <span>RECENT ORDERS</span>
            <Link
              href="/admin/orders"
              className="text-lilac hover:text-paper transition-colors text-[11px]"
            >
              VIEW ALL &rarr;
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-ink bg-paper-dim/50 font-mono text-[10px] font-bold uppercase tracking-wider text-ink-soft">
                  <th className="px-5 py-3">ORDER #</th>
                  <th className="px-4 py-3">CUSTOMER</th>
                  <th className="px-4 py-3 text-center">ITEMS</th>
                  <th className="px-4 py-3 text-right">TOTAL</th>
                  <th className="px-5 py-3 text-right">STATUS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/20 text-sm">
                {recentOrders.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-8 text-center font-mono text-xs text-ink-soft"
                    >
                      NO ORDERS YET.
                    </td>
                  </tr>
                ) : (
                  recentOrders.map((order) => {
                    const count = (order.order_items ?? []).reduce(
                      (s, i) => s + i.quantity,
                      0
                    );
                    const slug = order.order_code.replace(/^#/, "");
                    return (
                      <tr
                        key={order.id}
                        className="hover:bg-paper-dim/60 transition-colors"
                      >
                        <td className="px-5 py-3.5 font-mono text-xs font-bold text-ink whitespace-nowrap">
                          <Link
                            href={`/admin/orders?order=${encodeURIComponent(slug)}`}
                            className="hover:text-violet underline-offset-4 hover:underline"
                          >
                            {order.order_code}
                          </Link>
                        </td>
                        <td className="px-4 py-3.5 font-body font-semibold text-ink whitespace-nowrap">
                          {order.customer_name}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-ink-soft text-center tabular-nums">
                          {count}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs font-bold text-ink text-right tabular-nums whitespace-nowrap">
                          {formatMoney(order.total_cents)}
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <OrderStatusPill status={order.status} />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right: Low Stock Alerts */}
        <section className="xl:col-span-4 bg-paper border-2 border-ink zs-shadow-md overflow-hidden">
          <div className="bg-obsidian text-paper px-5 py-3 border-b-2 border-ink flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
            <span>LOW STOCK ALERTS</span>
            <span className="px-2 py-0.5 bg-warning text-ink border border-ink font-mono text-[10px] font-bold uppercase tabular-nums">
              {lowStockAlerts.length} SKUS
            </span>
          </div>

          <div className="divide-y-2 divide-ink/15">
            {lowStockAlerts.length === 0 ? (
              <div className="p-6 text-center font-mono text-xs text-success font-bold">
                ALL VARIANT INVENTORY IS HEALTHY.
              </div>
            ) : (
              lowStockAlerts.slice(0, 5).map((alert) => (
                <div
                  key={alert.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-body text-sm font-bold text-ink truncate">
                      {alert.title}
                    </p>
                    <p
                      className={cn(
                        "font-mono text-[10px] font-bold uppercase tracking-wider truncate mt-0.5",
                        alert.soldOut ? "text-sale" : "text-ink-soft"
                      )}
                    >
                      {alert.subtitle}
                    </p>
                  </div>
                  <Link
                    href="/admin/drops"
                    className="px-3 py-1.5 bg-paper text-ink border-2 border-ink font-mono text-[10px] font-bold uppercase tracking-wider hover:bg-lilac transition-colors shrink-0"
                  >
                    RESTOCK
                  </Link>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
