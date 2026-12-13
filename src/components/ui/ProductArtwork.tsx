import type { ProductCategory } from "@/types/database";
import { cn } from "@/lib/format";

interface ProductArtworkProps {
  category: ProductCategory;
  name: string;
  sku?: string;
  colorHex?: string;
  className?: string;
  compact?: boolean;
}

/**
 * High-contrast architectural merch vector artwork used whenever a product
 * does not have external photography uploaded yet. Matches ZeroShop's
 * #D9D9D9 image canvas with crisp ink outlines and colorway accents.
 */
export function ProductArtwork({
  category,
  name,
  sku,
  colorHex = "#0A090D",
  className,
  compact = false,
}: ProductArtworkProps) {
  const isLightFill =
    colorHex.toUpperCase() === "#FFFFFF" || colorHex.toUpperCase() === "#F4F1FA";
  const accentStroke = isLightFill ? "#0A090D" : "#FFFFFF";

  return (
    <div
      className={cn(
        "relative w-full h-full bg-img-placeholder flex items-center justify-center overflow-hidden select-none",
        className
      )}
    >
      {/* Subtle architectural blueprint grid */}
      <div
        className="absolute inset-0 opacity-25 pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(to right, #0A090D 1px, transparent 1px), linear-gradient(to bottom, #0A090D 1px, transparent 1px)",
          backgroundSize: compact ? "16px 16px" : "24px 24px",
        }}
      />

      {/* Category silhouette SVG */}
      <svg
        viewBox="0 0 160 160"
        className={cn(
          "relative z-10 drop-shadow-[4px_4px_0_#0A090D]",
          compact ? "w-12 h-12" : "w-3/5 h-3/5 max-w-[168px] max-h-[168px]"
        )}
        role="img"
        aria-label={name}
      >
        {category === "tees" && (
          <g>
            <path
              d="M52 26 L30 42 L18 68 L38 78 L46 62 L46 136 L114 136 L114 62 L122 78 L142 68 L130 42 L108 26 C100 36 60 36 52 26 Z"
              fill={colorHex}
              stroke="#0A090D"
              strokeWidth="4"
              strokeLinejoin="miter"
            />
            <rect
              x="64"
              y="56"
              width="32"
              height="32"
              fill={isLightFill ? "#7C3AED" : "#C06BF0"}
              stroke="#0A090D"
              strokeWidth="3"
            />
            <circle cx="72" cy="64" r="3" fill="#FFFFFF" stroke="#0A090D" strokeWidth="1.5" />
          </g>
        )}

        {category === "hoodies" && (
          <g>
            <path
              d="M56 22 C66 14 94 14 104 22 L114 38 L138 56 L142 114 L122 118 L116 74 L116 138 L44 138 L44 74 L38 118 L18 114 L22 56 L46 38 Z"
              fill={colorHex}
              stroke="#0A090D"
              strokeWidth="4"
              strokeLinejoin="miter"
            />
            <path
              d="M60 28 C68 42 92 42 100 28"
              fill="none"
              stroke={accentStroke}
              strokeWidth="3"
            />
            <rect
              x="58"
              y="96"
              width="44"
              height="24"
              fill="none"
              stroke={accentStroke}
              strokeWidth="3"
            />
            <rect
              x="68"
              y="56"
              width="24"
              height="18"
              fill={isLightFill ? "#0A090D" : "#7C3AED"}
              stroke="#0A090D"
              strokeWidth="2.5"
            />
          </g>
        )}

        {category === "mousepads" && (
          <g>
            <rect
              x="16"
              y="46"
              width="128"
              height="68"
              rx="4"
              fill={colorHex}
              stroke="#0A090D"
              strokeWidth="4"
            />
            <rect
              x="24"
              y="54"
              width="112"
              height="52"
              fill="none"
              stroke="#7C3AED"
              strokeWidth="2.5"
              strokeDasharray="6 4"
            />
            <rect
              x="34"
              y="66"
              width="24"
              height="24"
              fill="#C06BF0"
              stroke="#0A090D"
              strokeWidth="2.5"
            />
            <line x1="68" y1="74" x2="122" y2="74" stroke={accentStroke} strokeWidth="3" />
            <line x1="68" y1="84" x2="104" y2="84" stroke="#C06BF0" strokeWidth="3" />
          </g>
        )}

        {category === "keychains" && (
          <g>
            <circle
              cx="80"
              cy="34"
              r="14"
              fill="none"
              stroke="#0A090D"
              strokeWidth="5"
            />
            <line x1="80" y1="48" x2="80" y2="66" stroke="#0A090D" strokeWidth="5" />
            <rect
              x="46"
              y="66"
              width="68"
              height="68"
              fill={colorHex}
              stroke="#0A090D"
              strokeWidth="4"
            />
            <circle
              cx="62"
              cy="82"
              r="6"
              fill="#FFFFFF"
              stroke="#0A090D"
              strokeWidth="2.5"
            />
            <rect
              x="66"
              y="98"
              width="34"
              height="18"
              fill="#C06BF0"
              stroke="#0A090D"
              strokeWidth="2.5"
            />
          </g>
        )}
      </svg>

      {!compact && sku && (
        <span className="absolute bottom-2 right-2 z-10 font-mono text-[9px] font-bold uppercase tracking-widest text-ink/60 bg-paper/80 px-1.5 py-0.5 border border-ink/30">
          {sku}
        </span>
      )}
    </div>
  );
}
