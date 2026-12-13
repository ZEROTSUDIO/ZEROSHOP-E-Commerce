"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { ZeroShopLogo } from "@/components/ui/ZeroShopLogo";

export function StoreFooter() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [feedback, setFeedback] = useState("");

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) return;

    setStatus("loading");
    setFeedback("");

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("newsletter_subscribers")
        .insert({ email: trimmed });

      if (error) {
        if (error.code === "23505") {
          setStatus("success");
          setFeedback("You are already on the Drop List!");
          setEmail("");
          return;
        }
        throw error;
      }

      setStatus("success");
      setFeedback("Subscribed! Watch your inbox for Drop 02.");
      setEmail("");
    } catch {
      setStatus("error");
      setFeedback("Please enter a valid email address.");
    }
  };

  return (
    <footer className="w-full bg-obsidian text-paper border-t-2 border-ink">
      <div className="max-w-[1280px] mx-auto px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Brand Column */}
          <div className="lg:col-span-3 space-y-4">
            <ZeroShopLogo variant="dark" />
            <p className="font-body text-sm text-annot leading-relaxed max-w-[260px]">
              Independent studio merch &amp; desk gear. Shipped worldwide in small
              batches.
            </p>
          </div>

          {/* Shop Links */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-lilac">
              SHOP
            </h3>
            <ul className="space-y-2 font-body text-sm text-lavender/80">
              <li>
                <Link href="/shop" className="hover:text-paper transition-colors">
                  All Merch
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=tees"
                  className="hover:text-paper transition-colors"
                >
                  Tees
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=hoodies"
                  className="hover:text-paper transition-colors"
                >
                  Hoodies
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=mousepads"
                  className="hover:text-paper transition-colors"
                >
                  Mousepads
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=keychains"
                  className="hover:text-paper transition-colors"
                >
                  Keychains
                </Link>
              </li>
            </ul>
          </div>

          {/* Help Links */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-lilac">
              HELP
            </h3>
            <ul className="space-y-2 font-body text-sm text-lavender/80">
              <li>
                <Link href="/cart" className="hover:text-paper transition-colors">
                  Shipping &amp; Delivery
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-paper transition-colors">
                  Returns &amp; Exchanges
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-paper transition-colors">
                  Size Guide
                </Link>
              </li>
              <li>
                <Link href="/orders/ZS-10482" className="hover:text-paper transition-colors">
                  Track Order
                </Link>
              </li>
            </ul>
          </div>

          {/* About Links */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-lilac">
              ABOUT
            </h3>
            <ul className="space-y-2 font-body text-sm text-lavender/80">
              <li>
                <Link href="/" className="hover:text-paper transition-colors">
                  Our Studio
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-paper transition-colors">
                  Materials &amp; Care
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-paper transition-colors">
                  Drop Archive
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-paper transition-colors">
                  Admin Console
                </Link>
              </li>
            </ul>
          </div>

          {/* Newsletter Column */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-lilac">
              NEWSLETTER
            </h3>
            <p className="font-body text-sm text-lavender/80">
              Get notified first on new drops &amp; restocks.
            </p>
            <form onSubmit={handleSubscribe} className="flex gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
                aria-label="Newsletter email"
                className="flex-1 min-w-0 h-10 px-3 bg-midnight border-2 border-midnight-border font-body text-xs text-paper placeholder:text-annot focus:outline-none focus:border-lilac"
              />
              <button
                type="submit"
                disabled={status === "loading"}
                className="h-10 px-4 bg-violet text-paper border-2 border-paper font-mono text-xs font-bold uppercase tracking-wider hover:bg-violet-deep transition-colors cursor-pointer disabled:opacity-50"
              >
                {status === "loading" ? "..." : "JOIN"}
              </button>
            </form>
            {feedback && (
              <p
                className={`font-mono text-[11px] ${
                  status === "error" ? "text-sale" : "text-lilac"
                }`}
              >
                {feedback}
              </p>
            )}
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-12 pt-6 border-t border-midnight-border flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-[11px] uppercase tracking-wider text-annot">
          <p>&copy; 2026 ZEROSHOP. ALL RIGHTS RESERVED.</p>
          <div className="flex items-center gap-3">
            <span>PRIVACY</span>
            <span>·</span>
            <span>TERMS</span>
            <span>·</span>
            <span>COOKIES</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
