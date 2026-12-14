import type { OrderStatus, PaymentStatus } from "@/types/database";
import { cn } from "@/lib/format";

const ORDER_STATUS_STYLES: Record<
  OrderStatus,
  { label: string; className: string }
> = {
  pending_payment: {
    label: "PENDING",
    // Warning amber always uses Midnight Ink text
    className: "bg-warning text-ink border-ink",
  },
  paid: {
    label: "PAID",
    className: "bg-success text-paper border-ink",
  },
  processing: {
    label: "PROCESSING",
    className: "bg-violet text-paper border-ink",
  },
  shipped: {
    label: "SHIPPED",
    // Lilac always uses Midnight Ink text
    className: "bg-lilac text-ink border-ink",
  },
  delivered: {
    label: "DELIVERED",
    className: "bg-obsidian text-paper border-ink",
  },
  cancelled: {
    label: "CANCELLED",
    className: "bg-sale text-paper border-ink",
  },
};

export function OrderStatusPill({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  const cfg = ORDER_STATUS_STYLES[status] ?? ORDER_STATUS_STYLES.pending_payment;
  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 border-2 font-mono text-[10px] font-bold uppercase tracking-wider leading-tight whitespace-nowrap select-none",
        cfg.className,
        className
      )}
    >
      {cfg.label}
    </span>
  );
}

const PAYMENT_STATUS_STYLES: Record<
  PaymentStatus,
  { label: string; className: string }
> = {
  pending: { label: "UNPAID", className: "bg-warning text-ink border-ink" },
  paid: { label: "SETTLED", className: "bg-success text-paper border-ink" },
  failed: { label: "FAILED", className: "bg-sale text-paper border-ink" },
  expired: { label: "EXPIRED", className: "bg-paper-dim text-ink-soft border-ink" },
  refunded: { label: "REFUNDED", className: "bg-obsidian text-paper border-ink" },
};

export function PaymentStatusPill({
  status,
  className,
}: {
  status: PaymentStatus;
  className?: string;
}) {
  const cfg = PAYMENT_STATUS_STYLES[status] ?? PAYMENT_STATUS_STYLES.pending;
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 border-2 font-mono text-[10px] font-bold uppercase tracking-wider leading-tight whitespace-nowrap select-none",
        cfg.className,
        className
      )}
    >
      {cfg.label}
    </span>
  );
}
