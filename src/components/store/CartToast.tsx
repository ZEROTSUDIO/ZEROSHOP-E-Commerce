"use client";

import { useCart } from "@/context/CartContext";

export function CartToast() {
  const { toast, openDrawer, dismissToast } = useCart();

  if (!toast) return null;

  return (
    <div
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 pointer-events-auto"
      role="status"
      aria-live="polite"
    >
      <div className="bg-obsidian text-paper border-2 border-ink px-4 py-2.5 zs-shadow-sm flex items-center gap-3 font-mono text-xs font-bold uppercase tracking-wider whitespace-nowrap">
        <span className="w-2 h-2 rounded-full bg-success shrink-0" aria-hidden="true" />
        <span>{toast.message}</span>
        {toast.showViewCart && (
          <button
            type="button"
            onClick={() => {
              dismissToast();
              openDrawer();
            }}
            className="text-lilac underline underline-offset-4 hover:text-paper transition-colors cursor-pointer"
          >
            VIEW CART
          </button>
        )}
      </div>
    </div>
  );
}
