import Link from "next/link";
import { cn } from "@/lib/format";

interface ZeroShopLogoProps {
  variant?: "light" | "dark";
  href?: string | null;
  className?: string;
  size?: "sm" | "md";
}

export function ZeroShopLogo({
  variant = "light",
  href = "/",
  className,
  size = "md",
}: ZeroShopLogoProps) {
  const isDark = variant === "dark";
  const boxSize = size === "sm" ? "w-5 h-5" : "w-6 h-6";
  const textSize = size === "sm" ? "text-xl" : "text-2xl";

  const content = (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span
        className={cn(
          boxSize,
          "inline-flex items-start justify-start p-1 border-2 shrink-0",
          isDark
            ? "bg-lilac border-paper"
            : "bg-violet border-ink shadow-[2px_2px_0_#0A090D]"
        )}
        aria-hidden="true"
      >
        <span
          className={cn(
            "w-1.5 h-1.5 rounded-full border",
            isDark ? "bg-paper border-ink" : "bg-paper border-ink"
          )}
        />
      </span>
      <span
        className={cn(
          "font-display uppercase tracking-wider leading-none",
          textSize,
          isDark ? "text-paper" : "text-ink"
        )}
      >
        ZEROSHOP
      </span>
    </span>
  );

  if (href === null) return content;

  return (
    <Link
      href={href}
      className="inline-flex items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet"
    >
      {content}
    </Link>
  );
}
