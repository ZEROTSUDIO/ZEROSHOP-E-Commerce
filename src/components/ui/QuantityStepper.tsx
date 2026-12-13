"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/format";

interface QuantityStepperProps {
  value: number;
  min?: number;
  max?: number;
  onChange: (next: number) => void;
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
}

export function QuantityStepper({
  value,
  min = 1,
  max = 99,
  onChange,
  size = "sm",
  disabled = false,
  className,
}: QuantityStepperProps) {
  const height = size === "sm" ? "h-8" : "h-10";
  const btnWidth = size === "sm" ? "w-8" : "w-10";

  return (
    <div
      className={cn(
        "inline-flex items-center border-2 border-ink bg-paper font-mono text-xs font-bold select-none",
        disabled && "opacity-50 pointer-events-none",
        className
      )}
    >
      <button
        type="button"
        aria-label="Decrease quantity"
        disabled={disabled || value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        className={cn(
          height,
          btnWidth,
          "inline-flex items-center justify-center border-r-2 border-ink hover:bg-paper-dim transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        )}
      >
        <Minus className="w-3 h-3" strokeWidth={2.5} />
      </button>
      <span
        className={cn(
          height,
          "min-w-9 px-2 inline-flex items-center justify-center text-ink tabular-nums"
        )}
        aria-live="polite"
      >
        {value}
      </span>
      <button
        type="button"
        aria-label="Increase quantity"
        disabled={disabled || value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        className={cn(
          height,
          btnWidth,
          "inline-flex items-center justify-center border-l-2 border-ink hover:bg-paper-dim transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        )}
      >
        <Plus className="w-3 h-3" strokeWidth={2.5} />
      </button>
    </div>
  );
}
