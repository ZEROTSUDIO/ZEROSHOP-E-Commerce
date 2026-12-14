"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, LogIn, LogOut, Menu, Search, X } from "lucide-react";
import type { AdminUserInfo } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/format";
import { ZeroShopLogo } from "@/components/ui/ZeroShopLogo";

interface AdminShellProps {
  user: AdminUserInfo;
  isDemo: boolean;
  activeOrdersCount: number;
  lowStockCount: number;
  liveDropLabel: string;
  children: ReactNode;
}

interface NavItem {
  label: string;
  href: string;
  matchExact?: boolean;
  badgeType?: "orders" | "low_stock";
}

interface NavGroup {
  section: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    section: "// 01 OPERATIONS",
    items: [
      { label: "OVERVIEW", href: "/admin", matchExact: true },
      { label: "ORDERS", href: "/admin/orders", badgeType: "orders" },
    ],
  },
  {
    section: "// 02 CATALOG",
    items: [
      { label: "PRODUCTS", href: "/admin/products" },
      {
        label: "INVENTORY & DROPS",
        href: "/admin/drops",
        badgeType: "low_stock",
      },
    ],
  },
  {
    section: "// 03 GROWTH",
    items: [{ label: "CUSTOMERS & PROMOS", href: "/admin/customers" }],
  },
];

function getBreadcrumbTitle(pathname: string): string {
  if (pathname === "/admin") return "ADMIN // OVERVIEW";
  if (pathname.startsWith("/admin/orders")) return "ADMIN // ORDERS";
  if (pathname === "/admin/products/new") return "ADMIN // NEW PRODUCT";
  if (pathname.startsWith("/admin/products/")) return "ADMIN // EDIT PRODUCT";
  if (pathname.startsWith("/admin/products")) return "ADMIN // PRODUCTS";
  if (pathname.startsWith("/admin/drops")) return "ADMIN // INVENTORY & DROPS";
  if (pathname.startsWith("/admin/customers"))
    return "ADMIN // CUSTOMERS & PROMOS";
  return "ADMIN // CONSOLE";
}

export function AdminShell({
  user,
  isDemo,
  activeOrdersCount,
  lowStockCount,
  liveDropLabel,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setMobileNavOpen(false);
    setAccountMenuOpen(false);
  }, [pathname]);

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    if (trimmed.startsWith("#") || trimmed.toUpperCase().startsWith("ZS-")) {
      router.push(`/admin/orders?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push(`/admin/products?q=${encodeURIComponent(trimmed)}`);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } finally {
      setSigningOut(false);
      router.push("/admin/login");
      router.refresh();
    }
  };

  const isItemActive = (href: string, matchExact?: boolean) => {
    if (matchExact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-paper text-ink">
      {/* Sidebar Brand Header */}
      <div className="h-16 px-4 border-b-2 border-ink flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <ZeroShopLogo variant="light" href="/admin" size="sm" />
          <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-violet truncate">
            OPS // v0.1
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close admin sidebar"
          className="lg:hidden text-ink hover:text-violet cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Groups */}
      <nav
        aria-label="Admin navigation"
        className="flex-1 overflow-y-auto px-3 py-5 space-y-6"
      >
        {NAV_GROUPS.map((group) => (
          <div key={group.section} className="space-y-1.5">
            <p className="px-2.5 font-mono text-[10px] font-bold uppercase tracking-widest text-annot">
              {group.section}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const active = isItemActive(item.href, item.matchExact);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center justify-between gap-2 px-3 py-2.5 font-mono text-xs font-bold uppercase tracking-wider transition-all",
                      active
                        ? "bg-obsidian text-paper border-2 border-ink shadow-[3px_3px_0_#7C3AED]"
                        : "text-ink border-2 border-transparent hover:bg-paper-dim hover:border-ink/20"
                    )}
                  >
                    <span className="truncate">{item.label}</span>
                    {item.badgeType === "orders" && activeOrdersCount > 0 && (
                      <span className="min-w-6 px-1.5 py-0.5 text-center bg-violet text-paper font-mono text-[10px] font-bold tabular-nums">
                        {activeOrdersCount}
                      </span>
                    )}
                    {item.badgeType === "low_stock" && lowStockCount > 0 && (
                      <span className="min-w-6 px-1.5 py-0.5 text-center bg-warning text-ink border border-ink font-mono text-[10px] font-bold tabular-nums">
                        {lowStockCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Obsidian Operator Card */}
      <div className="p-3 shrink-0">
        <div className="bg-obsidian text-paper border-2 border-ink p-3.5 space-y-2">
          <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-wider">
            <span
              className={cn(
                "w-2 h-2 rounded-full shrink-0",
                isDemo ? "bg-warning" : "bg-success"
              )}
            />
            <span className={isDemo ? "text-warning" : "text-success"}>
              {isDemo ? "DEMO MODE" : "ONLINE"} · {liveDropLabel}
            </span>
          </div>

          <p className="font-body text-xs font-bold text-paper truncate">
            {user.fullName} · Admin
          </p>

          <div className="pt-1 flex items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase">
            <Link
              href="/"
              className="text-lilac hover:text-paper transition-colors"
            >
              VIEW STOREFRONT &rarr;
            </Link>
            {isDemo ? (
              <Link
                href="/admin/login"
                className="text-lavender/80 hover:text-paper transition-colors inline-flex items-center gap-1"
              >
                <LogIn className="w-3 h-3" /> LOGIN
              </Link>
            ) : (
              <button
                type="button"
                disabled={signingOut}
                onClick={handleSignOut}
                className="text-lavender/80 hover:text-sale transition-colors inline-flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3 h-3" /> OUT
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-paper-dim text-ink">
      {/* Desktop Fixed Sidebar (248px) */}
      <aside className="hidden lg:block w-[248px] shrink-0 border-r-2 border-ink bg-paper sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation"
        >
          <div
            className="fixed inset-0 bg-ink/60"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[264px] h-full border-r-2 border-ink bg-paper">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Right Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 h-16 bg-paper border-b-2 border-ink px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden w-9 h-9 border-2 border-ink bg-paper flex items-center justify-center hover:bg-paper-dim cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4 text-ink" strokeWidth={2.4} />
            </button>

            <span className="font-mono text-xs font-bold uppercase tracking-wider text-ink truncate">
              {getBreadcrumbTitle(pathname)}
            </span>

            {isDemo && (
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 bg-warning text-ink border-2 border-ink font-mono text-[10px] font-bold uppercase">
                DEMO MODE
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Global Admin Search */}
            <form
              onSubmit={handleGlobalSearch}
              className="hidden md:block relative"
            >
              <Search
                className="w-3.5 h-3.5 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={2.4}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search orders, SKUs..."
                aria-label="Search orders or SKUs"
                className="w-48 xl:w-64 h-10 pl-8 pr-3 border-2 border-ink bg-paper-dim/50 font-body text-xs text-ink placeholder:text-annot focus:outline-none focus:border-violet focus:bg-paper"
              />
            </form>

            {/* + NEW PRODUCT CTA */}
            <Link
              href="/admin/products/new"
              className="h-10 px-3.5 sm:px-4 bg-violet text-paper border-2 border-ink font-mono text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 zs-shadow-sm hover:bg-violet-deep hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#0A090D] transition-all"
            >
              <span>+ NEW PRODUCT</span>
            </Link>

            {/* Low-Stock Alerts Bell */}
            <Link
              href="/admin/drops"
              aria-label={`Low stock alerts (${lowStockCount})`}
              title={`Low stock alerts (${lowStockCount})`}
              className="relative w-10 h-10 border-2 border-ink bg-paper flex items-center justify-center hover:bg-paper-dim transition-colors"
            >
              <Bell className="w-4 h-4 text-ink" strokeWidth={2.2} />
              {lowStockCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-sale border border-paper" />
              )}
            </Link>

            {/* Admin Initials Avatar + Quick Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((v) => !v)}
                aria-label="Operator account menu"
                className="w-10 h-10 bg-lilac text-ink border-2 border-ink font-mono text-xs font-bold uppercase flex items-center justify-center hover:brightness-95 transition-all cursor-pointer"
              >
                {user.initials}
              </button>

              {accountMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-paper border-2 border-ink zs-shadow-md z-40 overflow-hidden">
                  <div className="bg-obsidian text-paper px-4 py-3 border-b-2 border-ink">
                    <p className="font-body text-xs font-bold truncate">
                      {user.fullName}
                    </p>
                    <p className="font-mono text-[10px] text-lavender/80 truncate">
                      {user.email}
                    </p>
                  </div>
                  <div className="p-2 space-y-1 font-mono text-[11px] font-bold uppercase">
                    <Link
                      href="/"
                      className="block px-3 py-2 hover:bg-paper-dim text-ink"
                    >
                      VIEW STOREFRONT &rarr;
                    </Link>
                    {isDemo ? (
                      <Link
                        href="/admin/login"
                        className="block px-3 py-2 hover:bg-lilac text-ink"
                      >
                        SIGN IN WITH SUPABASE
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled={signingOut}
                        onClick={handleSignOut}
                        className="w-full text-left px-3 py-2 hover:bg-sale/10 text-sale cursor-pointer"
                      >
                        {signingOut ? "SIGNING OUT..." : "SIGN OUT"}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content Canvas (#F4F1FA) */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
