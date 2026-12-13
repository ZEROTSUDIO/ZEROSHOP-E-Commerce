import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Drop, ProductWithVariants } from "@/types/database";
import { ProductDetailClient } from "@/components/store/ProductDetailClient";
import { ProductCard } from "@/components/store/ProductCard";

export const dynamic = "force-dynamic";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("name, description")
    .eq("slug", slug)
    .eq("status", "active")
    .maybeSingle();

  if (!data) {
    return { title: "Product Not Found — ZEROSHOP" };
  }

  return {
    title: `${data.name} — ZEROSHOP`,
    description: data.description,
  };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: productData } = await supabase
    .from("products")
    .select("*, product_variants(*)")
    .eq("slug", slug)
    .eq("status", "active")
    .maybeSingle();

  if (!productData) {
    notFound();
  }

  const product = productData as ProductWithVariants;

  const [dropRes, relatedRes] = await Promise.all([
    product.drop_id
      ? supabase.from("drops").select("*").eq("id", product.drop_id).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from("products")
      .select("*, product_variants(*)")
      .eq("status", "active")
      .neq("id", product.id)
      .order("featured", { ascending: false })
      .order("id", { ascending: true })
      .limit(8),
  ]);

  const drop = (dropRes.data ?? null) as Drop | null;
  const candidates = (relatedRes.data ?? []) as ProductWithVariants[];

  // Mix same-category and cross-category featured picks cleanly
  const sameCategory = candidates.filter((p) => p.category === product.category);
  const otherCategory = candidates.filter((p) => p.category !== product.category);
  const related = [...otherCategory.slice(0, 3), ...sameCategory.slice(0, 1)];
  for (const item of candidates) {
    if (related.length >= 4) break;
    if (!related.some((r) => r.id === item.id)) related.push(item);
  }

  return (
    <div className="bg-paper text-ink pb-24 md:pb-16">
      <ProductDetailClient product={product} drop={drop} />

      {/* YOU MAY ALSO LIKE */}
      {related.length > 0 && (
        <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-8 pb-6">
          <h2 className="font-display text-3xl sm:text-4xl uppercase tracking-wide text-ink mb-6">
            YOU MAY ALSO LIKE
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {related.slice(0, 4).map((item) => (
              <ProductCard key={item.id} product={item} showQuickAdd />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
