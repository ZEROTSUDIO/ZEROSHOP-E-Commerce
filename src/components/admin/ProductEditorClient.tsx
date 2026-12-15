"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Plus, Trash2, X } from "lucide-react";
import type {
  Drop,
  ProductBadge,
  ProductCategory,
  ProductStatus,
  ProductWithVariants,
} from "@/types/database";
import { cn, formatMoney, getDiscountPercent } from "@/lib/format";
import { ProductArtwork } from "@/components/ui/ProductArtwork";

interface VariantDraft {
  localKey: string;
  id?: number;
  sku: string;
  color_name: string;
  color_hex: string;
  size: string;
  stock_on_hand: number;
}

interface ProductEditorClientProps {
  mode: "create" | "edit";
  product?: ProductWithVariants;
  drops: Drop[];
}

const COLOR_PRESETS = [
  { name: "Midnight Ink", hex: "#0A090D" },
  { name: "Neon Lilac", hex: "#C06BF0" },
  { name: "Electric Violet", hex: "#7C3AED" },
  { name: "Canvas Paper", hex: "#FFFFFF" },
  { name: "Concrete Grey", hex: "#9CA3AF" },
];

const APPAREL_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];

function slugify(val: string): string {
  return val
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function centsToDollarInput(cents: number | null | undefined): string {
  if (!cents) return "";
  return (cents / 100).toFixed(2);
}

function dollarInputToCents(val: string): number {
  const num = Number(val.replace(/[^0-9.]/g, ""));
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.round(num * 100);
}

export function ProductEditorClient({
  mode,
  product,
  drops,
}: ProductEditorClientProps) {
  const router = useRouter();

  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [sku, setSku] = useState(product?.sku ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [detailsText, setDetailsText] = useState(
    (product?.details ?? []).join("\n")
  );
  const [category, setCategory] = useState<ProductCategory>(
    product?.category ?? "tees"
  );
  const [status, setStatus] = useState<ProductStatus>(
    product?.status ?? "active"
  );
  const [badge, setBadge] = useState<ProductBadge | "">(
    product?.badge ?? ""
  );
  const [dropId, setDropId] = useState<string>(
    product?.drop_id ? String(product.drop_id) : ""
  );
  const [featured, setFeatured] = useState<boolean>(product?.featured ?? false);

  const [priceStr, setPriceStr] = useState(
    product ? centsToDollarInput(product.price_cents) : "28.00"
  );
  const [compareAtStr, setCompareAtStr] = useState(
    centsToDollarInput(product?.compare_at_cents)
  );

  const [tags, setTags] = useState<string[]>(product?.tags ?? ["drop-01"]);
  const [tagInput, setTagInput] = useState("");

  const [imageUrls, setImageUrls] = useState<string[]>(
    product?.image_urls ?? []
  );
  const [newImageUrl, setNewImageUrl] = useState("");

  const [activeColor, setActiveColor] = useState(
    product?.product_variants?.[0]
      ? {
          name: product.product_variants[0].color_name,
          hex: product.product_variants[0].color_hex,
        }
      : COLOR_PRESETS[0]
  );

  const [variants, setVariants] = useState<VariantDraft[]>(() => {
    if (product?.product_variants && product.product_variants.length > 0) {
      return [...product.product_variants]
        .sort((a, b) => {
          const ia = APPAREL_SIZES.indexOf(a.size.toUpperCase());
          const ib = APPAREL_SIZES.indexOf(b.size.toUpperCase());
          if (ia !== -1 && ib !== -1) return ia - ib;
          return a.id - b.id;
        })
        .map((v) => ({
          localKey: `existing-${v.id}`,
          id: v.id,
          sku: v.sku,
          color_name: v.color_name,
          color_hex: v.color_hex,
          size: v.size,
          stock_on_hand: v.stock_on_hand,
        }));
    }
    return [
      {
        localKey: "new-1",
        sku: "ZS-NEW-001-M",
        color_name: "Midnight Ink",
        color_hex: "#0A090D",
        size: "M",
        stock_on_hand: 20,
      },
      {
        localKey: "new-2",
        sku: "ZS-NEW-001-L",
        color_name: "Midnight Ink",
        color_hex: "#0A090D",
        size: "L",
        stock_on_hand: 20,
      },
    ];
  });

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const priceCents = dollarInputToCents(priceStr);
  const compareAtCents = compareAtStr.trim()
    ? dollarInputToCents(compareAtStr)
    : null;
  const discountPct = getDiscountPercent(priceCents, compareAtCents);

  const totalUnits = useMemo(
    () => variants.reduce((sum, v) => sum + (Number(v.stock_on_hand) || 0), 0),
    [variants]
  );

  const handleNameChange = (val: string) => {
    setName(val);
    if (mode === "create" && !product) {
      setSlug(slugify(val));
    }
  };

  const applyColorPreset = (preset: { name: string; hex: string }) => {
    setActiveColor(preset);
    setVariants((prev) =>
      prev.map((v) => ({
        ...v,
        color_name: preset.name,
        color_hex: preset.hex,
      }))
    );
  };

  const handleGenerateApparelMatrix = () => {
    const baseSku = (sku.trim() || "ZS-ITEM-001").toUpperCase();
    const colorCode = activeColor.name
      .replace(/[^A-Za-z]/g, "")
      .slice(0, 3)
      .toUpperCase();

    setVariants((prev) => {
      const bySize = new Map(prev.map((v) => [v.size.toUpperCase(), v]));
      return APPAREL_SIZES.map((sz) => {
        const existing = bySize.get(sz);
        if (existing) return existing;
        return {
          localKey: `gen-${sz}-${Date.now()}`,
          sku: `${baseSku}-${colorCode}-${sz}`,
          color_name: activeColor.name,
          color_hex: activeColor.hex,
          size: sz,
          stock_on_hand: 15,
        };
      });
    });
  };

  const handleAddVariantRow = () => {
    const baseSku = (sku.trim() || "ZS-ITEM-001").toUpperCase();
    const idx = variants.length + 1;
    setVariants((prev) => [
      ...prev,
      {
        localKey: `row-${Date.now()}-${idx}`,
        sku: `${baseSku}-V${idx}`,
        color_name: activeColor.name,
        color_hex: activeColor.hex,
        size: category === "keychains" ? "One Size" : "M",
        stock_on_hand: 10,
      },
    ]);
  };

  const updateVariant = (
    localKey: string,
    patch: Partial<VariantDraft>
  ) => {
    setVariants((prev) =>
      prev.map((v) => (v.localKey === localKey ? { ...v, ...patch } : v))
    );
  };

  const removeVariant = (localKey: string) => {
    setVariants((prev) => prev.filter((v) => v.localKey !== localKey));
  };

  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter" && e.key !== ",") return;
    e.preventDefault();
    const cleaned = tagInput.trim().toLowerCase().replace(/,/g, "");
    if (cleaned && !tags.includes(cleaned)) {
      setTags((prev) => [...prev, cleaned]);
    }
    setTagInput("");
  };

  const handleAddImageUrl = () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed || imageUrls.length >= 6) return;
    setImageUrls((prev) => [...prev, trimmed]);
    setNewImageUrl("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedNotice(null);

    try {
      const payload = {
        name: name.trim(),
        slug: (slug.trim() || slugify(name)).trim(),
        sku: sku.trim().toUpperCase(),
        category,
        description: description.trim(),
        details: detailsText
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean),
        price_cents: priceCents,
        compare_at_cents: compareAtCents,
        status,
        badge: badge === "" ? null : badge,
        featured,
        drop_id: dropId ? Number(dropId) : null,
        tags,
        image_urls: imageUrls,
        variants: variants.map((v) => ({
          id: v.id,
          sku: v.sku.trim().toUpperCase(),
          color_name: v.color_name.trim(),
          color_hex: v.color_hex.trim(),
          size: v.size.trim(),
          variant_label: `${v.color_name.trim()} / ${v.size.trim()}`,
          stock_on_hand: Math.max(0, Math.floor(Number(v.stock_on_hand) || 0)),
        })),
      };

      const endpoint =
        mode === "edit" && product
          ? `/api/admin/products/${product.id}`
          : "/api/admin/products";
      const method = mode === "edit" ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = (await res.json()) as {
        product?: { id: number };
        error?: string;
      };

      if (!res.ok) {
        throw new Error(json.error ?? "Failed to save product.");
      }

      if (mode === "create" && json.product?.id) {
        router.push(`/admin/products/${json.product.id}`);
        router.refresh();
        return;
      }

      setSavedNotice("Changes saved to Supabase.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save product.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!product) return;
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const j = (await res.json()) as { error?: string };
        throw new Error(j.error ?? "Failed to delete product.");
      }
      router.push("/admin/products");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
      setDeleting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Top Breadcrumb + Heading + Save Bar */}
      <div className="space-y-2">
        <Link
          href="/admin/products"
          className="inline-block font-mono text-[11px] font-bold uppercase tracking-wider text-violet underline underline-offset-4 hover:text-violet-deep"
        >
          &larr; BACK TO PRODUCTS
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h1 className="font-display text-3xl sm:text-5xl uppercase tracking-wide text-ink leading-none truncate">
            {mode === "edit"
              ? `EDIT PRODUCT: ${name || product?.name}`
              : "NEW PRODUCT"}
          </h1>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/admin/products"
              className="h-10 px-4 bg-paper text-ink border-2 border-ink font-mono text-xs font-bold uppercase tracking-wider inline-flex items-center hover:bg-paper-dim transition-colors"
            >
              DISCARD
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="h-10 px-5 bg-violet text-paper border-2 border-ink font-mono text-xs font-bold uppercase tracking-wider zs-shadow-sm hover:bg-violet-deep transition-colors cursor-pointer disabled:opacity-60"
            >
              {saving
                ? "SAVING..."
                : mode === "edit"
                ? "SAVE CHANGES"
                : "CREATE PRODUCT"}
            </button>
          </div>
        </div>
      </div>

      {/* Feedback Alerts */}
      {error && (
        <div className="border-2 border-sale bg-sale/10 px-4 py-3 font-mono text-xs font-bold text-sale">
          ⚠ {error}
        </div>
      )}
      {savedNotice && (
        <div className="border-2 border-success bg-success/10 px-4 py-3 font-mono text-xs font-bold text-success flex items-center justify-between gap-2">
          <span>✓ {savedNotice}</span>
          {product && (
            <Link
              href={`/products/${slug || product.slug}`}
              target="_blank"
              className="underline hover:text-ink"
            >
              VIEW ON STOREFRONT &rarr;
            </Link>
          )}
        </div>
      )}

      {/* Main 2-Column Editor Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* ================================================================
            LEFT COLUMN (8 COLS): GENERAL INFO / MEDIA / VARIANTS MATRIX
           ================================================================ */}
        <div className="xl:col-span-8 space-y-6">
          {/* 01 / GENERAL INFO */}
          <section className="bg-paper border-2 border-ink zs-shadow-sm overflow-hidden">
            <div className="bg-obsidian text-paper px-5 py-3 border-b-2 border-ink font-mono text-xs font-bold uppercase tracking-wider">
              01 / GENERAL INFO
            </div>
            <div className="p-5 sm:p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                <div className="sm:col-span-8 space-y-1.5">
                  <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink-soft">
                    PRODUCT TITLE *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="Zip Hoodie — Lilac"
                    className="w-full h-11 px-3.5 border-2 border-ink bg-paper font-body text-sm text-ink focus:outline-none focus:border-violet"
                  />
                </div>
                <div className="sm:col-span-4 space-y-1.5">
                  <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink-soft">
                    BASE SKU *
                  </label>
                  <input
                    type="text"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value.toUpperCase())}
                    placeholder="ZS-HDY-002"
                    className="w-full h-11 px-3.5 border-2 border-ink bg-paper font-mono text-xs font-bold uppercase text-ink focus:outline-none focus:border-violet"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink-soft">
                  URL SLUG *
                </label>
                <div className="flex items-center border-2 border-ink bg-paper-dim/50">
                  <span className="px-3 font-mono text-xs text-ink-soft border-r-2 border-ink h-10 inline-flex items-center">
                    /products/
                  </span>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => setSlug(slugify(e.target.value))}
                    placeholder="zip-hoodie-lilac"
                    className="flex-1 h-10 px-3 bg-paper font-mono text-xs text-ink focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink-soft">
                  DESCRIPTION
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Heavyweight 440gsm brushed cotton fleece..."
                  className="w-full p-3.5 border-2 border-ink bg-paper font-body text-sm text-ink focus:outline-none focus:border-violet resize-y"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink-soft">
                  SPECIFICATION BULLETS (ONE PER LINE)
                </label>
                <textarea
                  rows={3}
                  value={detailsText}
                  onChange={(e) => setDetailsText(e.target.value)}
                  placeholder={"440gsm brushed fleece interior\nTwo-way matte black YKK metal zipper"}
                  className="w-full p-3.5 border-2 border-ink bg-paper font-mono text-xs text-ink focus:outline-none focus:border-violet resize-y"
                />
              </div>
            </div>
          </section>

          {/* 02 / MEDIA GALLERY */}
          <section className="bg-paper border-2 border-ink zs-shadow-sm overflow-hidden">
            <div className="bg-obsidian text-paper px-5 py-3 border-b-2 border-ink flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
              <span>02 / MEDIA GALLERY</span>
              <span className="text-lilac text-[10px]">
                {Math.max(1, imageUrls.length)} / 6 SLOTS
              </span>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                {/* Slot 1: Live Studio Artwork Cover Preview */}
                <div className="relative aspect-square border-2 border-violet shadow-[3px_3px_0_#7C3AED] overflow-hidden">
                  <span className="absolute top-1.5 left-1.5 z-20 px-1.5 py-0.5 bg-violet text-paper font-mono text-[9px] font-bold uppercase">
                    COVER
                  </span>
                  <ProductArtwork
                    category={category}
                    name={name || "Preview"}
                    sku={sku}
                    colorHex={activeColor.hex}
                    compact
                  />
                </div>

                {imageUrls.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="relative aspect-square border-2 border-ink bg-paper-dim p-2 flex flex-col justify-between overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setImageUrls((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove image URL"
                      className="self-end w-6 h-6 bg-paper border border-ink flex items-center justify-center hover:bg-sale hover:text-paper cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                    <p className="font-mono text-[9px] text-ink-soft break-all line-clamp-3">
                      {url}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  placeholder="Paste image URL (https://... or /images/...)"
                  className="flex-1 h-10 px-3 border-2 border-dashed border-violet bg-paper-dim/40 font-mono text-xs text-ink placeholder:text-ink-soft focus:outline-none focus:border-solid"
                />
                <button
                  type="button"
                  onClick={handleAddImageUrl}
                  className="h-10 px-4 bg-paper text-violet border-2 border-violet font-mono text-[11px] font-bold uppercase hover:bg-violet hover:text-paper transition-colors cursor-pointer shrink-0"
                >
                  + ADD URL
                </button>
              </div>
            </div>
          </section>

          {/* 03 / VARIANTS & STOCK MATRIX */}
          <section className="bg-paper border-2 border-ink zs-shadow-sm overflow-hidden">
            <div className="bg-obsidian text-paper px-5 py-3 border-b-2 border-ink flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
              <span>03 / VARIANTS &amp; STOCK MATRIX</span>
              <span className="text-lilac text-[10px] tabular-nums">
                {totalUnits} TOTAL UNITS
              </span>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              {/* Color Preset Picker + Quick Matrix Generators */}
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b-2 border-ink">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-[11px] font-bold uppercase text-ink-soft">
                    COLORWAY:
                  </span>
                  {COLOR_PRESETS.map((preset) => {
                    const selected =
                      activeColor.hex.toUpperCase() ===
                      preset.hex.toUpperCase();
                    return (
                      <button
                        key={preset.name}
                        type="button"
                        title={preset.name}
                        onClick={() => applyColorPreset(preset)}
                        className={cn(
                          "w-7 h-7 border-2 border-ink transition-transform cursor-pointer",
                          selected
                            ? "ring-2 ring-violet ring-offset-2 scale-105"
                            : "hover:scale-105"
                        )}
                        style={{ backgroundColor: preset.hex }}
                      />
                    );
                  })}
                  <span className="font-mono text-[11px] font-bold text-ink ml-1">
                    {activeColor.name}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(category === "tees" || category === "hoodies") && (
                    <button
                      type="button"
                      onClick={handleGenerateApparelMatrix}
                      className="px-3 py-1.5 bg-paper-dim text-ink border-2 border-ink font-mono text-[10px] font-bold uppercase hover:bg-lilac transition-colors cursor-pointer"
                    >
                      + XS–XXL MATRIX
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleAddVariantRow}
                    className="px-3 py-1.5 bg-paper text-ink border-2 border-ink font-mono text-[10px] font-bold uppercase hover:bg-paper-dim transition-colors cursor-pointer inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> ADD ROW
                  </button>
                </div>
              </div>

              {/* Variants Editable Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b-2 border-ink font-mono text-[10px] font-bold uppercase tracking-wider text-ink-soft">
                      <th className="py-2 pr-3">SIZE / VARIANT</th>
                      <th className="py-2 px-2">VARIANT SKU</th>
                      <th className="py-2 px-2">PRICE</th>
                      <th className="py-2 px-2">STOCK QTY</th>
                      <th className="py-2 pl-2 text-right">DEL</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink/15">
                    {variants.map((v) => {
                      const isOut = v.stock_on_hand <= 0;
                      return (
                        <tr key={v.localKey}>
                          <td className="py-2.5 pr-3">
                            <input
                              type="text"
                              required
                              value={v.size}
                              onChange={(e) =>
                                updateVariant(v.localKey, {
                                  size: e.target.value,
                                })
                              }
                              className={cn(
                                "w-28 h-9 px-2.5 border-2 border-ink font-mono text-xs font-bold uppercase focus:outline-none focus:border-violet",
                                isOut ? "text-sale" : "text-ink"
                              )}
                            />
                          </td>

                          <td className="py-2.5 px-2">
                            <input
                              type="text"
                              required
                              value={v.sku}
                              onChange={(e) =>
                                updateVariant(v.localKey, {
                                  sku: e.target.value.toUpperCase(),
                                })
                              }
                              className="w-full min-w-[160px] h-9 px-2.5 border-2 border-ink/40 font-mono text-xs text-ink-soft uppercase focus:outline-none focus:border-violet"
                            />
                          </td>

                          <td className="py-2.5 px-2 font-mono text-xs font-bold text-ink tabular-nums whitespace-nowrap">
                            {formatMoney(priceCents)}
                          </td>

                          <td className="py-2.5 px-2">
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                min={0}
                                value={v.stock_on_hand}
                                onChange={(e) =>
                                  updateVariant(v.localKey, {
                                    stock_on_hand: Math.max(
                                      0,
                                      parseInt(e.target.value || "0", 10) || 0
                                    ),
                                  })
                                }
                                className={cn(
                                  "w-24 h-9 px-2.5 border-2 font-mono text-xs font-bold tabular-nums focus:outline-none",
                                  isOut
                                    ? "border-sale text-sale bg-sale/5"
                                    : "border-ink text-ink bg-paper focus:border-violet"
                                )}
                              />
                              {isOut && (
                                <span className="font-mono text-[10px] font-bold text-sale uppercase">
                                  OUT
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-2.5 pl-2 text-right">
                            <button
                              type="button"
                              onClick={() => removeVariant(v.localKey)}
                              aria-label={`Remove variant ${v.size}`}
                              className="w-8 h-8 border border-ink/40 inline-flex items-center justify-center text-ink-soft hover:border-sale hover:text-sale cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>

        {/* ================================================================
            RIGHT SIDEBAR (4 COLS): STATUS / PRICING / ORGANIZATION
           ================================================================ */}
        <aside className="xl:col-span-4 space-y-6">
          {/* STATUS & VISIBILITY */}
          <section className="bg-paper border-2 border-ink zs-shadow-sm overflow-hidden">
            <div className="bg-obsidian text-paper px-5 py-3 border-b-2 border-ink font-mono text-xs font-bold uppercase tracking-wider">
              STATUS &amp; VISIBILITY
            </div>
            <div className="p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink-soft">
                  PUBLISH STATUS
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ProductStatus)}
                  className="w-full h-10 px-3 border-2 border-ink bg-paper font-mono text-xs font-bold uppercase text-ink cursor-pointer focus:outline-none focus:border-violet"
                >
                  <option value="active">STATUS: ACTIVE</option>
                  <option value="draft">STATUS: DRAFT</option>
                  <option value="archived">STATUS: ARCHIVED</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink-soft">
                  CAPSULE DROP
                </label>
                <select
                  value={dropId}
                  onChange={(e) => setDropId(e.target.value)}
                  className="w-full h-10 px-3 border-2 border-ink bg-paper font-mono text-xs font-bold uppercase text-ink cursor-pointer focus:outline-none focus:border-violet"
                >
                  <option value="">NO DROP ASSIGNED</option>
                  {drops.map((d) => (
                    <option key={d.id} value={String(d.id)}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink-soft">
                  STOREFRONT BADGE
                </label>
                <select
                  value={badge}
                  onChange={(e) =>
                    setBadge(e.target.value as ProductBadge | "")
                  }
                  className="w-full h-10 px-3 border-2 border-ink bg-paper font-mono text-xs font-bold uppercase text-ink cursor-pointer focus:outline-none focus:border-violet"
                >
                  <option value="">BADGE: NONE</option>
                  <option value="new">BADGE: NEW</option>
                  <option value="sale">BADGE: SALE</option>
                  <option value="limited">BADGE: LIMITED</option>
                  <option value="low_stock">BADGE: LOW STOCK</option>
                  <option value="sold_out">BADGE: SOLD OUT</option>
                </select>
              </div>

              <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={featured}
                  onClick={() => setFeatured((v) => !v)}
                  className={cn(
                    "w-4 h-4 border-2 border-ink flex items-center justify-center cursor-pointer",
                    featured ? "bg-violet text-paper" : "bg-paper"
                  )}
                >
                  {featured && <Check className="w-3 h-3" strokeWidth={3} />}
                </button>
                <span className="font-body text-sm font-bold text-ink">
                  Featured in Home Hero &amp; Best Sellers
                </span>
              </label>
            </div>
          </section>

          {/* PRICING */}
          <section className="bg-paper border-2 border-ink zs-shadow-sm overflow-hidden">
            <div className="bg-obsidian text-paper px-5 py-3 border-b-2 border-ink flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
              <span>PRICING</span>
              {discountPct && (
                <span className="px-2 py-0.5 bg-sale text-paper font-mono text-[10px] font-bold">
                  -{discountPct}% OFF
                </span>
              )}
            </div>
            <div className="p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink-soft">
                  COMPARE AT PRICE ($)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={compareAtStr}
                  onChange={(e) => setCompareAtStr(e.target.value)}
                  placeholder="68.00 (optional)"
                  className="w-full h-10 px-3 border-2 border-ink bg-paper font-mono text-sm text-ink placeholder:text-annot focus:outline-none focus:border-violet"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink-soft">
                  SELLING PRICE ($) *
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={priceStr}
                  onChange={(e) => setPriceStr(e.target.value)}
                  placeholder="54.00"
                  className="w-full h-10 px-3 border-2 border-violet bg-paper font-mono text-sm font-bold text-ink focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* ORGANIZATION */}
          <section className="bg-paper border-2 border-ink zs-shadow-sm overflow-hidden">
            <div className="bg-obsidian text-paper px-5 py-3 border-b-2 border-ink font-mono text-xs font-bold uppercase tracking-wider">
              ORGANIZATION
            </div>
            <div className="p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink-soft">
                  CATEGORY
                </label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as ProductCategory)
                  }
                  className="w-full h-10 px-3 border-2 border-ink bg-paper font-mono text-xs font-bold uppercase text-ink cursor-pointer focus:outline-none focus:border-violet"
                >
                  <option value="tees">CATEGORY: TEES</option>
                  <option value="hoodies">CATEGORY: HOODIES</option>
                  <option value="mousepads">CATEGORY: MOUSEPADS</option>
                  <option value="keychains">CATEGORY: KEYCHAINS</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink-soft">
                  TAGS
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 border-2 border-ink bg-paper-dim font-mono text-[11px] font-bold text-ink"
                    >
                      {t}
                      <button
                        type="button"
                        onClick={() =>
                          setTags((prev) => prev.filter((item) => item !== t))
                        }
                        aria-label={`Remove tag ${t}`}
                        className="hover:text-sale cursor-pointer"
                      >
                        &times;
                      </button>
                    </span>
                  ))}
                </div>
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleAddTag}
                  placeholder="Type tag & press Enter..."
                  className="w-full h-9 px-3 border-2 border-ink bg-paper font-mono text-xs text-ink placeholder:text-annot focus:outline-none focus:border-violet"
                />
              </div>
            </div>
          </section>

          {/* DANGER ZONE (EDIT MODE ONLY) */}
          {mode === "edit" && product && (
            <section className="bg-paper border-2 border-sale p-5 space-y-3">
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-sale">
                DANGER ZONE
              </p>
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="w-full py-2.5 px-4 bg-paper text-sale border-2 border-sale font-mono text-xs font-bold uppercase hover:bg-sale hover:text-paper transition-colors cursor-pointer"
                >
                  DELETE PRODUCT
                </button>
              ) : (
                <div className="space-y-2">
                  <p className="font-body text-xs text-ink-soft">
                    Permanently delete <strong>{product.name}</strong> and all
                    its variants?
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={handleDelete}
                      className="flex-1 py-2 bg-sale text-paper border-2 border-ink font-mono text-[11px] font-bold uppercase cursor-pointer"
                    >
                      {deleting ? "DELETING..." : "CONFIRM DELETE"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-3 py-2 bg-paper text-ink border-2 border-ink font-mono text-[11px] font-bold uppercase cursor-pointer"
                    >
                      CANCEL
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}
        </aside>
      </div>
    </form>
  );
}
