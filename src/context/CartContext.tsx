"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { ProductCategory, PromoDiscountType } from "@/types/database";
import { FREE_SHIPPING_THRESHOLD_CENTS } from "@/lib/format";

export interface CartItem {
  key: string; // `${productId}:${variantId}`
  productId: number;
  variantId: number;
  slug: string;
  sku: string;
  name: string;
  category: ProductCategory;
  colorName: string;
  colorHex: string;
  size: string;
  variantLabel: string;
  unitPriceCents: number;
  compareAtCents: number | null;
  quantity: number;
  maxStock: number;
}

export interface AppliedPromo {
  code: string;
  description: string;
  discountType: PromoDiscountType;
  discountValue: number;
  minOrderCents: number;
}

export interface CartToastState {
  id: number;
  message: string;
  showViewCart?: boolean;
}

interface CartContextValue {
  items: CartItem[];
  wishlist: string[]; // product slugs
  appliedPromo: AppliedPromo | null;
  isDrawerOpen: boolean;
  isHydrated: boolean;
  toast: CartToastState | null;
  itemCount: number;
  subtotalCents: number;
  freeShippingUnlocked: boolean;
  freeShippingRemainingCents: number;
  freeShippingProgress: number;
  addItem: (
    item: Omit<CartItem, "key" | "quantity">,
    quantity?: number,
    options?: { openDrawer?: boolean }
  ) => void;
  updateQuantity: (key: string, nextQuantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  toggleWishlist: (slug: string, productName?: string) => void;
  isWishlisted: (slug: string) => boolean;
  setAppliedPromo: (promo: AppliedPromo | null) => void;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
  showToast: (message: string, showViewCart?: boolean) => void;
  dismissToast: () => void;
}

const CART_STORAGE_KEY = "zeroshop_cart_v1";
const WISHLIST_STORAGE_KEY = "zeroshop_wishlist_v1";
const PROMO_STORAGE_KEY = "zeroshop_promo_v1";

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [appliedPromo, setAppliedPromoState] = useState<AppliedPromo | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const [toast, setToast] = useState<CartToastState | null>(null);

  // Hydrate from localStorage once on mount
  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) setItems(parsed);
      }
      const savedWishlist = localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (savedWishlist) {
        const parsed = JSON.parse(savedWishlist);
        if (Array.isArray(parsed)) setWishlist(parsed);
      }
      const savedPromo = localStorage.getItem(PROMO_STORAGE_KEY);
      if (savedPromo) {
        setAppliedPromoState(JSON.parse(savedPromo));
      }
    } catch {
      // Ignore malformed localStorage entries
    } finally {
      setIsHydrated(true);
    }
  }, []);

  // Persist cart
  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore quota errors
    }
  }, [items, isHydrated]);

  // Persist wishlist
  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // Ignore quota errors
    }
  }, [wishlist, isHydrated]);

  // Persist promo
  useEffect(() => {
    if (!isHydrated) return;
    try {
      if (appliedPromo) {
        localStorage.setItem(PROMO_STORAGE_KEY, JSON.stringify(appliedPromo));
      } else {
        localStorage.removeItem(PROMO_STORAGE_KEY);
      }
    } catch {
      // Ignore quota errors
    }
  }, [appliedPromo, isHydrated]);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = useCallback((message: string, showViewCart = false) => {
    setToast({ id: Date.now(), message, showViewCart });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const addItem = useCallback(
    (
      item: Omit<CartItem, "key" | "quantity">,
      quantity = 1,
      options?: { openDrawer?: boolean }
    ) => {
      if (quantity <= 0 || item.maxStock <= 0) return;
      const key = `${item.productId}:${item.variantId}`;

      setItems((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          return prev.map((i) =>
            i.key === key
              ? { ...i, quantity: Math.min(i.maxStock, i.quantity + quantity) }
              : i
          );
        }
        return [
          ...prev,
          { ...item, key, quantity: Math.min(item.maxStock, quantity) },
        ];
      });

      if (options?.openDrawer) {
        setIsDrawerOpen(true);
      } else {
        showToast(`ADDED TO CART`, true);
      }
    },
    [showToast]
  );

  const updateQuantity = useCallback((key: string, nextQuantity: number) => {
    setItems((prev) => {
      if (nextQuantity <= 0) {
        return prev.filter((item) => item.key !== key);
      }
      return prev.map((item) =>
        item.key === key
          ? { ...item, quantity: Math.min(item.maxStock, nextQuantity) }
          : item
      );
    });
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setAppliedPromoState(null);
  }, []);

  const toggleWishlist = useCallback(
    (slug: string, productName?: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(slug);
        if (exists) {
          showToast(
            productName ? `REMOVED ${productName.toUpperCase()}` : "REMOVED FROM WISHLIST",
            false
          );
          return prev.filter((s) => s !== slug);
        }
        showToast(
          productName ? `SAVED ${productName.toUpperCase()}` : "SAVED TO WISHLIST",
          false
        );
        return [...prev, slug];
      });
    },
    [showToast]
  );

  const isWishlisted = useCallback(
    (slug: string) => wishlist.includes(slug),
    [wishlist]
  );

  const setAppliedPromo = useCallback((promo: AppliedPromo | null) => {
    setAppliedPromoState(promo);
  }, []);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);
  const toggleDrawer = useCallback(() => setIsDrawerOpen((v) => !v), []);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotalCents = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0),
    [items]
  );

  const freeShippingUnlocked = subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS;
  const freeShippingRemainingCents = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD_CENTS - subtotalCents
  );
  const freeShippingProgress = Math.min(
    100,
    Math.round((subtotalCents / FREE_SHIPPING_THRESHOLD_CENTS) * 100)
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      wishlist,
      appliedPromo,
      isDrawerOpen,
      isHydrated,
      toast,
      itemCount,
      subtotalCents,
      freeShippingUnlocked,
      freeShippingRemainingCents,
      freeShippingProgress,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      toggleWishlist,
      isWishlisted,
      setAppliedPromo,
      openDrawer,
      closeDrawer,
      toggleDrawer,
      showToast,
      dismissToast,
    }),
    [
      items,
      wishlist,
      appliedPromo,
      isDrawerOpen,
      isHydrated,
      toast,
      itemCount,
      subtotalCents,
      freeShippingUnlocked,
      freeShippingRemainingCents,
      freeShippingProgress,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      toggleWishlist,
      isWishlisted,
      setAppliedPromo,
      openDrawer,
      closeDrawer,
      toggleDrawer,
      showToast,
      dismissToast,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
