import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/format";

export type ButtonVariant = "primary" | "secondary" | "dark" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  children: ReactNode;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-violet text-paper border-2 border-ink shadow-[4px_4px_0_#0A090D] hover:bg-violet-deep hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#0A090D] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[2px_2px_0_#0A090D]",
  secondary:
    "bg-paper text-ink border-2 border-ink shadow-[4px_4px_0_#0A090D] hover:bg-paper-dim hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#0A090D] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[2px_2px_0_#0A090D]",
  dark:
    "bg-ink text-paper border-2 border-ink shadow-[4px_4px_0_#7C3AED] hover:bg-obsidian hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#7C3AED] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[2px_2px_0_#7C3AED]",
  ghost:
    "bg-transparent text-ink border-2 border-transparent hover:border-ink hover:bg-paper-dim",
  danger:
    "bg-sale text-paper border-2 border-ink shadow-[4px_4px_0_#0A090D] hover:brightness-95 active:translate-x-0.5 active:translate-y-0.5 active:shadow-[2px_2px_0_#0A090D]",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-[11px]",
  md: "px-5 py-2.5 text-xs",
  lg: "px-6 py-3.5 text-xs",
  icon: "w-10 h-10 p-0",
};

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
  disabled,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center gap-2 font-mono font-bold uppercase tracking-wider transition-all cursor-pointer select-none",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet",
        "disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-img-placeholder disabled:text-ink-soft disabled:shadow-none disabled:hover:translate-x-0 disabled:hover:translate-y-0",
        variantStyles[variant],
        sizeStyles[size],
        fullWidth && "w-full",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
