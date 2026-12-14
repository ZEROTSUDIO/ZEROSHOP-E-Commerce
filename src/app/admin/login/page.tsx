import { Suspense } from "react";
import type { Metadata } from "next";
import { isAdminDemoMode } from "@/lib/admin-auth";
import { AdminLoginClient } from "@/components/admin/AdminLoginClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Sign In — ZEROSHOP OPS",
  description: "Sign in to the ZeroShop back-office admin console.",
};

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-paper-dim flex items-center justify-center font-mono text-xs uppercase text-ink-soft">
          LOADING AUTH CONSOLE...
        </div>
      }
    >
      <AdminLoginClient demoModeEnabled={isAdminDemoMode()} />
    </Suspense>
  );
}
