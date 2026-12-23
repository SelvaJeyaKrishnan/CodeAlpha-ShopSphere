"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { ShieldAlert } from "lucide-react";
import { LoadingState } from "@/components/ui";
import { sanitizeReturnPath } from "@/lib/auth";
import { useAuth } from "./auth-provider";

function buildSignInUrl(pathname: string): string {
  const safePath = sanitizeReturnPath(pathname, "/account");
  return `/auth/sign-in?returnTo=${encodeURIComponent(safePath)}`;
}

/**
 * Protects customer account pages (`/account/*`).
 * Never renders protected content while session status is loading.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace(buildSignInUrl(pathname));
    }
  }, [isAuthenticated, isLoading, pathname, router]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-warm-ivory p-4">
        <LoadingState
          label={isLoading ? "Checking your session..." : "Redirecting to sign in..."}
          className="w-full max-w-md"
        />
      </div>
    );
  }

  return <>{children}</>;
}

/**
 * Protects admin pages (`/admin/*`).
 * Allows only DB-verified `store_admin` or `ops_manager` roles.
 * Backend RBAC remains the final security authority.
 */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, isAdmin, isLoading, user } = useAuth();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace(buildSignInUrl(pathname));
    }
  }, [isAuthenticated, isLoading, pathname, router]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-warm-ivory p-4">
        <LoadingState
          label={isLoading ? "Verifying admin session..." : "Redirecting to sign in..."}
          className="w-full max-w-md"
        />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-warm-ivory p-4">
        <div
          role="alert"
          className="w-full max-w-md space-y-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-8 text-center"
        >
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-light-error-container text-light-error">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-headline-md font-semibold text-deep-charcoal">
              Access Denied
            </h1>
            <p className="text-body-sm text-light-on-surface-variant">
              Your account ({user?.email}) does not have administrator permissions
              to view the ShopSphere Admin Console.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/account"
              className="rounded-full bg-electric-blue px-5 py-2 text-label-md font-semibold text-light-on-primary hover:opacity-90"
            >
              Go to Account
            </Link>
            <Link
              href="/"
              className="rounded-full border border-light-outline-variant px-5 py-2 text-label-md font-semibold text-deep-charcoal hover:border-deep-charcoal"
            >
              Back to Store
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
