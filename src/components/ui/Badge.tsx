import type { ReactNode } from "react";
import type { ProductBadge } from "@/types/database";
import { cn } from "@/lib/format";

export type BadgeTone =
  | "new"
  | "sale"
  | "low_stock"
  | "sold_out"
  | "limited"
  | "lilac"
  | "violet"
  | "dark"
  | "success"
  | "paper";

const toneStyles: Record<BadgeTone, string> = {
  new: "bg-violet text-paper border-ink",
  sale: "bg-sale text-paper border-ink",
  // Strict WCAG AAA contrast rule: Warning & Lilac ALWAYS use Midnight Ink text
  low_stock: "bg-warning text-ink border-ink",
  sold_out: "bg-ink text-paper border-ink",
  limited: "bg-lilac text-ink border-ink",
  lilac: "bg-lilac text-ink border-ink",
  violet: "bg-violet text-paper border-ink",
  dark: "bg-obsidian text-paper border-ink",
  success: "bg-success text-paper border-ink",
  paper: "bg-paper text-ink border-ink",
};

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

export function Badge({ tone = "lilac", children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 border-2 font-mono text-[10px] font-bold uppercase tracking-wider leading-tight select-none",
        toneStyles[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function ProductStatusBadge({
  badge,
  discountPercent,
  className,
}: {
  badge: ProductBadge | null;
  discountPercent?: number | null;
  className?: string;
}) {
  if (!badge) return null;

  const label =
    badge === "sale" && discountPercent
      ? `SALE -${discountPercent}%`
      : badge === "low_stock"
      ? "LOW STOCK"
      : badge === "sold_out"
      ? "SOLD OUT"
      : badge.toUpperCase();

  return (
    <Badge tone={badge} className={className}>
      {label}
    </Badge>
  );
}
