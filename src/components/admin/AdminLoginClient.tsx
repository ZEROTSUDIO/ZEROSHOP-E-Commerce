"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Lock, ShieldAlert, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ZeroShopLogo } from "@/components/ui/ZeroShopLogo";
import { Badge } from "@/components/ui/Badge";

interface AdminLoginClientProps {
  demoModeEnabled: boolean;
}

export function AdminLoginClient({ demoModeEnabled }: AdminLoginClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/admin";
  const urlError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    urlError === "forbidden"
      ? "Your account is signed in, but does not have the 'admin' role in public.profiles."
      : null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const { data, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });

      if (signInError || !data.user) {
        setError(signInError?.message ?? "Invalid email or password.");
        setLoading(false);
        return;
      }

      // Verify profile role === 'admin' before redirecting
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profile?.role !== "admin" && !demoModeEnabled) {
        await supabase.auth.signOut();
        setError(
          "Access denied: this account does not have the 'admin' role. Promote it in Supabase SQL Editor first."
        );
        setLoading(false);
        return;
      }

      const safeNext = nextPath.startsWith("/admin") ? nextPath : "/admin";
      router.push(safeNext);
      router.refresh();
    } catch {
      setError("Unable to reach Supabase Auth. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper-dim flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar */}
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between py-2">
        <div className="flex items-center gap-2.5">
          <ZeroShopLogo variant="light" href="/" />
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-violet">
            OPS // v0.1
          </span>
        </div>
        <Link
          href="/"
          className="font-mono text-xs font-bold uppercase tracking-wider text-ink hover:text-violet transition-colors"
        >
          &larr; BACK TO STOREFRONT
        </Link>
      </div>

      {/* Centered Login Dossier Card */}
      <main className="w-full max-w-md mx-auto my-8">
        <div className="bg-paper border-2 border-ink zs-shadow-lg overflow-hidden">
          {/* Obsidian Header */}
          <div className="bg-obsidian text-paper px-6 py-4 border-b-2 border-ink flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
            <span className="inline-flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-lilac" />
              ADMIN CONSOLE // AUTH
            </span>
            <Badge tone="lilac">SUPABASE</Badge>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <h1 className="font-display text-4xl uppercase tracking-wide text-ink leading-none">
                OPERATOR SIGN IN
              </h1>
              <p className="font-body text-sm text-ink-soft">
                Sign in with an authorized ZeroShop administrator account to
                manage products, drops, orders, and promos.
              </p>
            </div>

            {error && (
              <div className="border-2 border-sale bg-sale/10 p-3.5 flex items-start gap-2.5 text-xs font-mono font-bold text-sale">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-email"
                  className="block font-mono text-[11px] font-bold uppercase tracking-wider text-ink"
                >
                  ADMIN EMAIL
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@zeroshop.studio"
                  className="w-full h-11 px-3.5 border-2 border-ink bg-paper font-body text-sm text-ink placeholder:text-annot focus:outline-none focus:border-violet"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-password"
                  className="block font-mono text-[11px] font-bold uppercase tracking-wider text-ink"
                >
                  PASSWORD
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full h-11 px-3.5 border-2 border-ink bg-paper font-body text-sm text-ink placeholder:text-annot focus:outline-none focus:border-violet"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 px-5 bg-violet text-paper border-2 border-ink font-mono text-xs font-bold uppercase tracking-wider zs-shadow-sm hover:bg-violet-deep hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#0A090D] active:translate-x-0.5 active:translate-y-0.5 transition-all cursor-pointer disabled:opacity-60"
              >
                {loading ? "VERIFYING CREDENTIALS..." : "SIGN IN TO CONSOLE"}
              </button>
            </form>

            {demoModeEnabled && (
              <div className="pt-4 border-t-2 border-ink space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-soft">
                    LOCAL DEV PREVIEW ENABLED
                  </span>
                  <Badge tone="low_stock">DEMO MODE</Badge>
                </div>
                <Link
                  href="/admin"
                  className="flex items-center justify-center gap-2 w-full py-3 px-4 bg-paper text-ink border-2 border-ink font-mono text-xs font-bold uppercase tracking-wider zs-shadow-sm hover:bg-lilac transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  ENTER DEMO CONSOLE
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}

            <div className="bg-paper-dim border-2 border-ink/20 p-3.5 space-y-1">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink">
                PROMOTE A SUPABASE USER TO ADMIN:
              </p>
              <code className="block font-mono text-[10px] text-ink-soft break-all">
                update public.profiles set role = &apos;admin&apos; where email =
                &apos;you@email.com&apos;;
              </code>
            </div>
          </div>
        </div>
      </main>

      <footer className="text-center font-mono text-[10px] uppercase tracking-widest text-annot py-2">
        ZEROSHOP OPS CONSOLE · PROTECTED BY SUPABASE RLS
      </footer>
    </div>
  );
}
