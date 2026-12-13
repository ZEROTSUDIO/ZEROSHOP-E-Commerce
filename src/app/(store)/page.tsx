import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type {
  Drop,
  ProductCategory,
  ProductWithVariants,
} from "@/types/database";
import { formatMoney, getDiscountPercent } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";
import { ProductArtwork } from "@/components/ui/ProductArtwork";
import { ProductCard } from "@/components/store/ProductCard";
import { DropCountdown } from "@/components/store/DropCountdown";
import { NewsletterBanner } from "@/components/store/NewsletterBanner";

export const dynamic = "force-dynamic";

const CATEGORIES: Array<{
  slug: ProductCategory;
  label: string;
  colorHex: string;
}> = [
  { slug: "tees", label: "TEES", colorHex: "#0A090D" },
  { slug: "hoodies", label: "HOODIES", colorHex: "#C06BF0" },
  { slug: "mousepads", label: "MOUSEPADS", colorHex: "#0A0812" },
  { slug: "keychains", label: "KEYCHAINS", colorHex: "#7C3AED" },
];

const NEW_ARRIVALS_ORDER = [
  "logo-tee-black",
  "zip-hoodie-lilac",
  "desk-mousepad-xl",
  "pixel-keychain-set",
  "grid-tee-violet",
  "zero-hoodie-black",
  "logo-tee-white",
  "studio-hoodie-grey",
];

const BEST_SELLERS_ORDER = [
  "logo-tee-black",
  "zero-hoodie-black",
  "mousepad-m",
  "metal-keychain",
];

function orderBySlugs(
  products: ProductWithVariants[],
  preferredSlugs: string[],
  limit: number
): ProductWithVariants[] {
  const map = new Map(products.map((p) => [p.slug, p]));
  const picked: ProductWithVariants[] = [];
  for (const slug of preferredSlugs) {
    const match = map.get(slug);
    if (match) picked.push(match);
  }
  for (const p of products) {
    if (picked.length >= limit) break;
    if (!picked.some((item) => item.id === p.id)) {
      picked.push(p);
    }
  }
  return picked.slice(0, limit);
}

export default async function HomePage() {
  const supabase = await createClient();

  const [productsRes, dropsRes] = await Promise.all([
    supabase
      .from("products")
      .select("*, product_variants(*)")
      .eq("status", "active")
      .order("id", { ascending: true }),
    supabase
      .from("drops")
      .select("*")
      .in("status", ["live", "scheduled"])
      .order("id", { ascending: true }),
  ]);

  const products = (productsRes.data ?? []) as ProductWithVariants[];
  const drops = (dropsRes.data ?? []) as Drop[];
  const liveDrop = drops.find((d) => d.status === "live") ?? drops[0] ?? null;

  // Featured hero product: Zip Hoodie — Lilac (fallback to first featured)
  const heroProduct =
    products.find((p) => p.slug === "zip-hoodie-lilac") ??
    products.find((p) => p.featured) ??
    products[0] ??
    null;

  const heroDiscount = heroProduct
    ? getDiscountPercent(heroProduct.price_cents, heroProduct.compare_at_cents)
    : null;
  const heroColorHex =
    heroProduct?.product_variants?.[0]?.color_hex ?? "#C06BF0";

  // Countdown spotlight product: Desk Mousepad XL
  const spotlightProduct =
    products.find((p) => p.slug === "desk-mousepad-xl") ??
    products.find((p) => p.category === "mousepads") ??
    heroProduct;

  // Category counts
  const categoryCounts = products.reduce<Record<string, number>>((acc, p) => {
    acc[p.category] = (acc[p.category] ?? 0) + 1;
    return acc;
  }, {});

  const newArrivals = orderBySlugs(products, NEW_ARRIVALS_ORDER, 8);
  const bestSellers = orderBySlugs(products, BEST_SELLERS_ORDER, 4);

  const dropBadgeLabel = liveDrop
    ? liveDrop.name.replace(" CAPSULE", "")
    : "DROP 01 // AUTUMN-WINTER";

  return (
    <div className="bg-paper text-ink">
      {/* ================================================================
          1. DIAGONAL SPLIT HERO
         ================================================================ */}
      <section className="relative overflow-hidden border-b-2 border-ink bg-violet-deep md:bg-lilac">
        {/* Desktop diagonal split backdrop */}
        <div
          className="hidden md:block absolute inset-0 bg-violet-deep zs-split-hero pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-[1280px] mx-auto px-4 sm:px-6 py-12 md:py-16 lg:py-20">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy Column */}
            <div className="md:col-span-6 lg:col-span-6 space-y-6">
              <Badge tone="lilac" className="px-3 py-1 text-[11px]">
                {dropBadgeLabel}
              </Badge>

              <h1 className="font-display text-6xl sm:text-7xl lg:text-[84px] uppercase tracking-wide text-paper leading-[0.95] drop-shadow-[4px_4px_0_#0A090D]">
                NEW DROP 01
              </h1>

              <p className="font-body text-base sm:text-lg text-lavender max-w-[460px] leading-relaxed">
                Heavyweight studio tees, boxy fleece hoodies, oversized desk
                mousepads &amp; metal keychains. Small-batch release.
              </p>

              {/* Desktop CTAs */}
              <div className="hidden md:flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  href="/shop"
                  className="inline-flex items-center justify-center px-6 py-3.5 bg-violet text-paper border-2 border-ink font-mono text-xs font-bold uppercase tracking-wider zs-shadow-sm hover:bg-obsidian hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#0A090D] transition-all"
                >
                  SHOP THE DROP
                </Link>
                <Link
                  href="/shop"
                  className="inline-flex items-center justify-center px-6 py-3.5 bg-paper text-ink border-2 border-ink font-mono text-xs font-bold uppercase tracking-wider zs-shadow-sm hover:bg-paper-dim hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#0A090D] transition-all"
                >
                  VIEW ALL MERCH
                </Link>
              </div>
            </div>

            {/* Right Tilted Featured Poster Card */}
            {heroProduct && (
              <div className="md:col-span-6 lg:col-span-6 flex flex-col items-center md:items-end">
                <div className="relative w-full max-w-[400px]">
                  {/* Hanging Top-Right Washi Tape Badge */}
                  {heroDiscount ? (
                    <span className="absolute -top-3.5 -right-2 sm:-right-4 z-30 bg-lilac text-ink border-2 border-ink px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider rotate-[3deg] shadow-[3px_3px_0_#0A090D] select-none">
                      SALE -{heroDiscount}%
                    </span>
                  ) : (
                    <span className="absolute -top-3.5 -right-2 sm:-right-4 z-30 bg-lilac text-ink border-2 border-ink px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider rotate-[3deg] shadow-[3px_3px_0_#0A090D] select-none">
                      FEATURED
                    </span>
                  )}

                  {/* Hanging Bottom-Left Washi Tape Badge (desktop) */}
                  <span className="hidden sm:inline-block absolute -bottom-3 -left-3 z-30 bg-lilac text-ink border-2 border-ink px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider -rotate-[3deg] shadow-[3px_3px_0_#0A090D] select-none">
                    LIMITED RUN
                  </span>

                  <Link
                    href={`/products/${heroProduct.slug}`}
                    style={{ "--r": "1.6deg" } as React.CSSProperties}
                    className="block bg-paper border-2 border-ink shadow-[8px_8px_0_#0A090D] zs-card-tilty overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
                  >
                    {/* Obsidian Title Bar */}
                    <div className="bg-obsidian text-paper px-4 py-2.5 border-b-2 border-ink flex items-center justify-between font-mono text-[11px] font-bold uppercase tracking-wider">
                      <span>FEATURED // 01</span>
                      <span className="text-lilac tabular-nums">
                        {formatMoney(heroProduct.price_cents)} USD
                      </span>
                    </div>

                    {/* Artwork Frame */}
                    <div className="aspect-[4/3] border-b-2 border-ink">
                      <ProductArtwork
                        category={heroProduct.category}
                        name={heroProduct.name}
                        sku={heroProduct.sku}
                        colorHex={heroColorHex}
                      />
                    </div>

                    {/* Caption Strip */}
                    <div className="px-5 py-4 bg-paper flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-display text-2xl uppercase tracking-wide text-ink leading-tight truncate">
                          {heroProduct.name}
                        </p>
                        <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-soft mt-0.5">
                          440GSM BRUSHED FLEECE · XS–XXL
                        </p>
                      </div>
                      <span className="md:hidden font-mono text-sm font-bold text-sale tabular-nums shrink-0">
                        {formatMoney(heroProduct.price_cents)}
                      </span>
                    </div>
                  </Link>
                </div>

                {/* Mobile Full-Width CTA under card */}
                <div className="md:hidden w-full max-w-[400px] mt-6">
                  <Link
                    href="/shop"
                    className="flex items-center justify-center w-full py-3.5 px-6 bg-violet text-paper border-2 border-ink font-mono text-xs font-bold uppercase tracking-wider zs-shadow-sm"
                  >
                    SHOP THE DROP
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ================================================================
          2. SHOP BY CATEGORY
         ================================================================ */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-14 pb-10">
        <div className="flex items-baseline justify-between gap-4 mb-6">
          <h2 className="font-display text-3xl sm:text-4xl uppercase tracking-wide text-ink">
            SHOP BY CATEGORY
          </h2>
          <Link
            href="/shop"
            className="font-mono text-xs font-bold uppercase tracking-wider text-violet hover:text-violet-deep transition-colors shrink-0"
          >
            VIEW ALL &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {CATEGORIES.map((cat) => {
            const count = categoryCounts[cat.slug] ?? 0;
            return (
              <Link
                key={cat.slug}
                href={`/shop?category=${cat.slug}`}
                className="group bg-paper border-2 border-ink zs-shadow-sm overflow-hidden flex flex-col transition-all duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#0A090D]"
              >
                <div className="aspect-[16/10] border-b-2 border-ink overflow-hidden">
                  <ProductArtwork
                    category={cat.slug}
                    name={cat.label}
                    colorHex={cat.colorHex}
                    className="transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="px-4 py-3 bg-paper flex items-baseline justify-between gap-2">
                  <span className="font-display text-xl sm:text-2xl uppercase tracking-wide text-ink group-hover:text-violet transition-colors">
                    {cat.label}
                  </span>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-soft tabular-nums">
                    {count} {count === 1 ? "ITEM" : "ITEMS"}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ================================================================
          3. NEW ARRIVALS (8-ITEM 4-COL GRID)
         ================================================================ */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-wrap items-baseline justify-between gap-3 mb-6">
          <h2 className="font-display text-3xl sm:text-4xl uppercase tracking-wide text-ink">
            NEW ARRIVALS
          </h2>
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-ink-soft">
            {newArrivals.length} NEW ITEMS // DROP 01
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {newArrivals.map((product) => (
            <ProductCard key={product.id} product={product} showQuickAdd />
          ))}
        </div>
      </section>

      {/* ================================================================
          4. OBSIDIAN LIMITED DROP COUNTDOWN STRIP
         ================================================================ */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10">
        <div className="bg-obsidian text-paper border-2 border-ink shadow-[8px_8px_0_#7C3AED] px-6 py-9 sm:px-10 sm:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Copy & Timer */}
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge tone="lilac">LIMITED</Badge>
                {liveDrop && (
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-lavender">
                    {liveDrop.sold_units} / {liveDrop.total_units} UNITS CLAIMED
                  </span>
                )}
              </div>

              <h2 className="font-display text-4xl sm:text-5xl uppercase tracking-wide text-paper leading-none">
                CAPSULE 01 CLOSES SOON
              </h2>

              <p className="font-body text-sm sm:text-base text-lavender/90 max-w-[500px] leading-relaxed">
                Limited studio desk gear &amp; capsule apparel. Once countdown
                hits zero, archive pieces won&apos;t restock this season.
              </p>

              <DropCountdown endsAt={liveDrop?.ends_at ?? null} />

              <div className="pt-2">
                <Link
                  href="/shop"
                  className="inline-flex items-center justify-center px-6 py-3 bg-violet text-paper border-2 border-paper font-mono text-xs font-bold uppercase tracking-wider hover:bg-violet-deep transition-colors"
                >
                  CLAIM DROP
                </Link>
              </div>
            </div>

            {/* Right Framed Spotlight Card */}
            {spotlightProduct && (
              <div className="hidden lg:flex lg:col-span-5 justify-end">
                <div className="relative w-full max-w-[300px]">
                  <span className="absolute -top-3 -left-3 z-20 bg-lilac text-ink border-2 border-ink px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider -rotate-2 shadow-[2px_2px_0_#0A090D] select-none">
                    DROP EXCLUSIVE
                  </span>

                  <Link
                    href={`/products/${spotlightProduct.slug}`}
                    className="block bg-paper text-ink border-2 border-ink shadow-[6px_6px_0_#C06BF0] -rotate-1 hover:rotate-0 transition-transform overflow-hidden"
                  >
                    <div className="aspect-[4/3] border-b-2 border-ink">
                      <ProductArtwork
                        category={spotlightProduct.category}
                        name={spotlightProduct.name}
                        sku={spotlightProduct.sku}
                        colorHex={
                          spotlightProduct.product_variants?.[0]?.color_hex ??
                          "#0A0812"
                        }
                      />
                    </div>
                    <div className="p-4 bg-paper">
                      <p className="font-body font-bold text-sm text-ink truncate">
                        {spotlightProduct.name} — Drop Ed.
                      </p>
                      <p className="font-mono text-xs font-bold text-violet mt-1 tabular-nums">
                        {formatMoney(spotlightProduct.price_cents)} USD
                      </p>
                    </div>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ================================================================
          5. BEST SELLERS (4-COL GRID)
         ================================================================ */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-10 pb-14">
        <div className="flex items-baseline justify-between gap-4 mb-6">
          <h2 className="font-display text-3xl sm:text-4xl uppercase tracking-wide text-ink">
            BEST SELLERS
          </h2>
          <Link
            href="/shop?sort=featured"
            className="font-mono text-xs font-bold uppercase tracking-wider text-violet hover:text-violet-deep transition-colors shrink-0"
          >
            SHOP ALL &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {bestSellers.map((product) => (
            <ProductCard key={product.id} product={product} showQuickAdd />
          ))}
        </div>
      </section>

      {/* ================================================================
          6. LILAC NEWSLETTER BAR
         ================================================================ */}
      <NewsletterBanner />
    </div>
  );
}
