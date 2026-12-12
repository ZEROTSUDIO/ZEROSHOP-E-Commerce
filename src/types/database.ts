export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type DropStatus = "draft" | "scheduled" | "live" | "paused" | "ended";
export type ProductCategory = "tees" | "hoodies" | "mousepads" | "keychains";
export type ProductStatus = "active" | "draft" | "archived";
export type ProductBadge = "new" | "sale" | "low_stock" | "sold_out" | "limited";
export type PromoDiscountType = "percent" | "fixed" | "free_shipping";
export type PromoStatus = "active" | "scheduled" | "expired";
export type ShippingMethod = "standard" | "express";
export type PaymentStatus = "pending" | "paid" | "failed" | "expired" | "refunded";
export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";
export type UserRole = "customer" | "admin";
export type CustomerSegment = "new" | "repeat" | "vip";

export interface ShippingAddress {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  segment: CustomerSegment;
  created_at: string;
  updated_at: string;
}

export interface Drop {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  status: DropStatus;
  starts_at: string | null;
  ends_at: string | null;
  total_units: number;
  sold_units: number;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: number;
  slug: string;
  sku: string;
  name: string;
  category: ProductCategory;
  description: string;
  details: string[];
  price_cents: number;
  compare_at_cents: number | null;
  status: ProductStatus;
  badge: ProductBadge | null;
  featured: boolean;
  drop_id: number | null;
  tags: string[];
  image_urls: string[];
  rating: number;
  reviews_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProductVariant {
  id: number;
  product_id: number;
  sku: string;
  color_name: string;
  color_hex: string;
  size: string;
  variant_label: string;
  stock_on_hand: number;
  stock_reserved: number;
  created_at: string;
  updated_at: string;
}

export interface ProductWithVariants extends Product {
  product_variants: ProductVariant[];
}

export interface Promo {
  id: number;
  code: string;
  description: string;
  discount_type: PromoDiscountType;
  discount_value: number;
  min_order_cents: number;
  max_uses: number | null;
  uses_count: number;
  vip_only: boolean;
  status: PromoStatus;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: number;
  order_code: string;
  user_id: string | null;
  email: string;
  customer_name: string;
  phone: string | null;
  shipping_address: ShippingAddress;
  shipping_method: ShippingMethod;
  shipping_cents: number;
  subtotal_cents: number;
  discount_cents: number;
  promo_code: string | null;
  total_cents: number;
  payment_method: string;
  payment_type: string | null;
  payment_status: PaymentStatus;
  midtrans_order_id: string | null;
  midtrans_transaction_id: string | null;
  midtrans_snap_token: string | null;
  midtrans_gross_amount_idr: number | null;
  stock_deducted: boolean;
  status: OrderStatus;
  tracking_number: string | null;
  carrier: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number | null;
  variant_id: number | null;
  title: string;
  variant_label: string;
  unit_price_cents: number;
  quantity: number;
  created_at: string;
}

export interface OrderWithItems extends Order {
  order_items: OrderItem[];
}

export interface NewsletterSubscriber {
  id: number;
  email: string;
  created_at: string;
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          role?: UserRole;
          segment?: CustomerSegment;
        };
        Update: {
          email?: string;
          full_name?: string | null;
          role?: UserRole;
          segment?: CustomerSegment;
        };
        Relationships: [];
      };
      drops: {
        Row: Drop;
        Insert: {
          slug: string;
          name: string;
          description?: string | null;
          status?: DropStatus;
          starts_at?: string | null;
          ends_at?: string | null;
          total_units?: number;
          sold_units?: number;
        };
        Update: {
          slug?: string;
          name?: string;
          description?: string | null;
          status?: DropStatus;
          starts_at?: string | null;
          ends_at?: string | null;
          total_units?: number;
          sold_units?: number;
        };
        Relationships: [];
      };
      products: {
        Row: Product;
        Insert: {
          slug: string;
          sku: string;
          name: string;
          category: ProductCategory;
          description?: string;
          details?: string[];
          price_cents: number;
          compare_at_cents?: number | null;
          status?: ProductStatus;
          badge?: ProductBadge | null;
          featured?: boolean;
          drop_id?: number | null;
          tags?: string[];
          image_urls?: string[];
          rating?: number;
          reviews_count?: number;
        };
        Update: {
          slug?: string;
          sku?: string;
          name?: string;
          category?: ProductCategory;
          description?: string;
          details?: string[];
          price_cents?: number;
          compare_at_cents?: number | null;
          status?: ProductStatus;
          badge?: ProductBadge | null;
          featured?: boolean;
          drop_id?: number | null;
          tags?: string[];
          image_urls?: string[];
          rating?: number;
          reviews_count?: number;
        };
        Relationships: [
          {
            foreignKeyName: "products_drop_id_fkey";
            columns: ["drop_id"];
            isOneToOne: false;
            referencedRelation: "drops";
            referencedColumns: ["id"];
          }
        ];
      };
      product_variants: {
        Row: ProductVariant;
        Insert: {
          product_id: number;
          sku: string;
          color_name: string;
          color_hex: string;
          size: string;
          variant_label: string;
          stock_on_hand?: number;
          stock_reserved?: number;
        };
        Update: {
          product_id?: number;
          sku?: string;
          color_name?: string;
          color_hex?: string;
          size?: string;
          variant_label?: string;
          stock_on_hand?: number;
          stock_reserved?: number;
        };
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          }
        ];
      };
      promos: {
        Row: Promo;
        Insert: {
          code: string;
          description?: string;
          discount_type: PromoDiscountType;
          discount_value?: number;
          min_order_cents?: number;
          max_uses?: number | null;
          uses_count?: number;
          vip_only?: boolean;
          status?: PromoStatus;
          expires_at?: string | null;
        };
        Update: {
          code?: string;
          description?: string;
          discount_type?: PromoDiscountType;
          discount_value?: number;
          min_order_cents?: number;
          max_uses?: number | null;
          uses_count?: number;
          vip_only?: boolean;
          status?: PromoStatus;
          expires_at?: string | null;
        };
        Relationships: [];
      };
      orders: {
        Row: Order;
        Insert: {
          order_code: string;
          user_id?: string | null;
          email: string;
          customer_name: string;
          phone?: string | null;
          shipping_address?: ShippingAddress;
          shipping_method?: ShippingMethod;
          shipping_cents?: number;
          subtotal_cents: number;
          discount_cents?: number;
          promo_code?: string | null;
          total_cents: number;
          payment_method?: string;
          payment_type?: string | null;
          payment_status?: PaymentStatus;
          midtrans_order_id?: string | null;
          midtrans_transaction_id?: string | null;
          midtrans_snap_token?: string | null;
          midtrans_gross_amount_idr?: number | null;
          stock_deducted?: boolean;
          status?: OrderStatus;
          tracking_number?: string | null;
          carrier?: string | null;
          notes?: string | null;
        };
        Update: {
          user_id?: string | null;
          email?: string;
          customer_name?: string;
          phone?: string | null;
          shipping_address?: ShippingAddress;
          shipping_method?: ShippingMethod;
          shipping_cents?: number;
          subtotal_cents?: number;
          discount_cents?: number;
          promo_code?: string | null;
          total_cents?: number;
          payment_method?: string;
          payment_type?: string | null;
          payment_status?: PaymentStatus;
          midtrans_order_id?: string | null;
          midtrans_transaction_id?: string | null;
          midtrans_snap_token?: string | null;
          midtrans_gross_amount_idr?: number | null;
          stock_deducted?: boolean;
          status?: OrderStatus;
          tracking_number?: string | null;
          carrier?: string | null;
          notes?: string | null;
        };
        Relationships: [];
      };
      order_items: {
        Row: OrderItem;
        Insert: {
          order_id: number;
          product_id?: number | null;
          variant_id?: number | null;
          title: string;
          variant_label: string;
          unit_price_cents: number;
          quantity: number;
        };
        Update: {
          title?: string;
          variant_label?: string;
          unit_price_cents?: number;
          quantity?: number;
        };
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_variant_id_fkey";
            columns: ["variant_id"];
            isOneToOne: false;
            referencedRelation: "product_variants";
            referencedColumns: ["id"];
          }
        ];
      };
      newsletter_subscribers: {
        Row: NewsletterSubscriber;
        Insert: {
          email: string;
        };
        Update: {
          email?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      finalize_midtrans_order_payment: {
        Args: {
          p_midtrans_order_id: string;
          p_transaction_id: string;
          p_payment_type: string;
        };
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
