import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export interface AdminUserInfo {
  id: string | null;
  email: string;
  fullName: string;
  initials: string;
  role: "admin";
}

export interface AdminSessionResult {
  authorized: boolean;
  isDemo: boolean;
  user: AdminUserInfo | null;
  reason?: "unauthenticated" | "forbidden";
}

export function isAdminDemoMode(): boolean {
  return process.env.NEXT_PUBLIC_ADMIN_DEMO_MODE === "true";
}

function deriveInitials(nameOrEmail: string): string {
  const cleaned = nameOrEmail.trim();
  if (!cleaned) return "ZS";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

/**
 * Validates the current Supabase user server-side (via getUser(), never trusting
 * user_metadata) and checks public.profiles.role === 'admin'.
 * Falls back to Demo Mode when NEXT_PUBLIC_ADMIN_DEMO_MODE=true.
 */
export async function getAdminSession(): Promise<AdminSessionResult> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const admin = createAdminClient();
      const { data: profile } = await admin
        .from("profiles")
        .select("email, full_name, role")
        .eq("id", user.id)
        .maybeSingle();

      if (profile?.role === "admin") {
        const displayName =
          profile.full_name?.trim() ||
          user.email?.split("@")[0] ||
          "ZeroShop Admin";
        return {
          authorized: true,
          isDemo: false,
          user: {
            id: user.id,
            email: profile.email || user.email || "",
            fullName: displayName,
            initials: deriveInitials(displayName),
            role: "admin",
          },
        };
      }

      if (!isAdminDemoMode()) {
        return {
          authorized: false,
          isDemo: false,
          user: null,
          reason: "forbidden",
        };
      }
    }
  } catch {
    // Fall through to demo mode check if auth lookup fails
  }

  if (isAdminDemoMode()) {
    return {
      authorized: true,
      isDemo: true,
      user: {
        id: null,
        email: "demo@zeroshop.studio",
        fullName: "Alex Rivera",
        initials: "AR",
        role: "admin",
      },
    };
  }

  return {
    authorized: false,
    isDemo: false,
    user: null,
    reason: "unauthenticated",
  };
}

/**
 * Server Component guard for /admin/* console routes.
 */
export async function requireAdminAccess(): Promise<{
  isDemo: boolean;
  user: AdminUserInfo;
}> {
  const session = await getAdminSession();
  if (!session.authorized || !session.user) {
    const suffix =
      session.reason === "forbidden" ? "?error=forbidden" : "";
    redirect(`/admin/login${suffix}`);
  }
  return { isDemo: session.isDemo, user: session.user };
}

/**
 * Route Handler guard for /api/admin/* endpoints.
 */
export async function assertAdminApiAccess(): Promise<
  | { ok: true; isDemo: boolean; user: AdminUserInfo }
  | { ok: false; status: 401 | 403; error: string }
> {
  const session = await getAdminSession();
  if (!session.authorized || !session.user) {
    return {
      ok: false,
      status: session.reason === "forbidden" ? 403 : 401,
      error:
        session.reason === "forbidden"
          ? "Admin role required."
          : "Authentication required.",
    };
  }
  return { ok: true, isDemo: session.isDemo, user: session.user };
}
