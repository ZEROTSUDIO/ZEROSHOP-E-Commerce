"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { cn } from "@/lib/format";
import { ZeroShopLogo } from "@/components/ui/ZeroShopLogo";

const NAV_LINKS = [
  { label: "SHOP", href: "/shop" },
  { label: "TEES", href: "/shop?category=tees" },
  { label: "HOODIES", href: "/shop?category=hoodies" },
  { label: "MOUSEPADS", href: "/shop?category=mousepads" },
  { label: "KEYCHAINS", href: "/shop?category=keychains" },
];

export function StoreHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const { itemCount, wishlist, openDrawer } = useCart();

  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileMenuOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setMobileMenuOpen(false);
    if (trimmed) {
      router.push(`/shop?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/shop");
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-paper border-b-2 border-ink">
        {/* Desktop Header */}
        <div className="hidden lg:flex max-w-[1280px] mx-auto px-6 h-[72px] items-center justify-between gap-6">
          <ZeroShopLogo variant="light" />

          <nav aria-label="Main navigation" className="flex items-center gap-7">
            {NAV_LINKS.map((link) => {
              const isActive =
                link.href === "/shop" && pathname === "/shop";
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  className={cn(
                    "font-mono text-xs font-bold uppercase tracking-wider transition-colors hover:text-violet",
                    isActive ? "text-violet underline underline-offset-4 decoration-2" : "text-ink"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search
                className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={2.2}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search merch..."
                aria-label="Search merch"
                className="w-48 xl:w-56 h-10 pl-9 pr-3 border-2 border-ink bg-paper-dim/50 font-body text-xs text-ink placeholder:text-annot focus:outline-none focus:border-violet focus:bg-paper transition-colors"
              />
            </form>

            <Link
              href="/shop?wishlist=1"
              aria-label={`Wishlist (${wishlist.length} items)`}
              className="relative w-10 h-10 border-2 border-ink bg-paper flex items-center justify-center hover:bg-paper-dim transition-colors"
            >
              <Heart
                className={cn(
                  "w-4 h-4 text-ink",
                  wishlist.length > 0 && "fill-lilac text-ink"
                )}
                strokeWidth={2.2}
              />
              {wishlist.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-4 h-4 px-1 bg-lilac text-ink border border-ink font-mono text-[9px] font-bold flex items-center justify-center">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <Link
              href="/admin"
              aria-label="Admin Console"
              title="Admin Console"
              className="w-10 h-10 border-2 border-ink bg-paper flex items-center justify-center hover:bg-paper-dim transition-colors"
            >
              <User className="w-4 h-4 text-ink" strokeWidth={2.2} />
            </Link>

            <button
              type="button"
              onClick={openDrawer}
              aria-label={`Open cart (${itemCount} items)`}
              className="h-10 px-4 bg-ink text-paper border-2 border-ink font-mono text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 hover:bg-obsidian transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" strokeWidth={2.2} />
              <span>CART</span>
              <span className="min-w-5 h-5 px-1.5 rounded-full bg-violet text-paper font-mono text-[10px] font-bold inline-flex items-center justify-center tabular-nums">
                {itemCount}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Header */}
        <div className="flex lg:hidden px-4 h-16 items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="w-10 h-10 border-2 border-ink bg-paper flex items-center justify-center hover:bg-paper-dim cursor-pointer"
          >
            <Menu className="w-5 h-5 text-ink" strokeWidth={2.4} />
          </button>

          <ZeroShopLogo variant="light" size="md" />

          <button
            type="button"
            onClick={openDrawer}
            aria-label={`Open cart (${itemCount} items)`}
            className="h-10 px-3 bg-ink text-paper border-2 border-ink inline-flex items-center gap-2 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" strokeWidth={2.2} />
            <span className="min-w-5 h-5 px-1.5 rounded-full bg-violet text-paper font-mono text-[10px] font-bold inline-flex items-center justify-center tabular-nums">
              {itemCount}
            </span>
          </button>
        </div>
      </header>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-ink/60"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />

          <div className="relative z-10 w-[85vw] max-w-[320px] h-full bg-paper border-r-2 border-ink flex flex-col">
            <div className="bg-obsidian text-paper px-5 py-4 flex items-center justify-between border-b-2 border-ink">
              <ZeroShopLogo variant="dark" size="sm" href="/" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="text-lilac hover:text-paper cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={2.5} />
              </button>
            </div>

            <div className="p-5 border-b-2 border-ink">
              <form onSubmit={handleSearchSubmit} className="relative">
                <Search className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search merch..."
                  className="w-full h-10 pl-9 pr-3 border-2 border-ink bg-paper-dim/50 font-body text-sm text-ink placeholder:text-annot focus:outline-none focus:border-violet"
                />
              </form>
            </div>

            <nav className="flex-1 overflow-y-auto p-5 flex flex-col gap-2">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-4 py-3 border-2 border-ink bg-paper font-mono text-xs font-bold uppercase tracking-wider text-ink hover:bg-lilac transition-colors zs-shadow-sm"
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            <div className="p-5 border-t-2 border-ink bg-paper-dim space-y-2.5">
              <Link
                href="/shop?wishlist=1"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between px-4 py-2.5 border-2 border-ink bg-paper font-mono text-xs font-bold uppercase text-ink"
              >
                <span className="inline-flex items-center gap-2">
                  <Heart className="w-4 h-4" /> WISHLIST
                </span>
                <span className="bg-lilac text-ink px-1.5 py-0.5 border border-ink text-[10px]">
                  {wishlist.length}
                </span>
              </Link>
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-4 py-2.5 border-2 border-ink bg-ink text-paper font-mono text-xs font-bold uppercase"
              >
                <User className="w-4 h-4 text-lilac" /> ADMIN CONSOLE
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
