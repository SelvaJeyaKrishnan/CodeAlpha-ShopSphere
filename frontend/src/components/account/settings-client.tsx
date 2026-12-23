"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertCircle, Info, KeyRound, LogOut } from "lucide-react";
import { useAuth } from "@/components/auth";
import { useAccount } from "./account-provider";

export function SettingsClient() {
  const router = useRouter();
  const { logout } = useAuth();
  const { preferences, updatePreferences } = useAccount();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  async function handleSignOut() {
    if (isSigningOut) return;
    setIsSigningOut(true);
    setLogoutError(null);
    const result = await logout();
    if (result.ok) {
      router.replace("/");
    } else {
      setLogoutError(result.error ?? "Unable to sign out right now.");
      setIsSigningOut(false);
    }
  }

  return (
    <div className="space-y-6">
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-body-sm text-light-on-surface-variant"
      >
        <Link href="/" className="hover:text-deep-charcoal">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/account" className="hover:text-deep-charcoal">
          Account
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-deep-charcoal">Account Settings</span>
      </nav>

      {/* Password & Security Card */}
      <section className="space-y-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 lg:p-8">
        <div className="border-b border-light-outline-variant pb-4">
          <h1 className="text-headline-md font-semibold text-deep-charcoal lg:text-headline-lg">
            Account Settings
          </h1>
          <p className="mt-1 text-body-md text-light-on-surface-variant">
            Manage account security and local notification preferences.
          </p>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="text-title-lg font-semibold text-deep-charcoal">
              Password &amp; Recovery
            </h2>
            <p className="flex items-start gap-2 text-body-sm text-light-on-surface-variant">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-electric-blue" aria-hidden="true" />
              <span>
                An authenticated change-password endpoint is not implemented yet. Use
                the password recovery flow to reset your password via a one-time token.
              </span>
            </p>
          </div>
          <Link
            href="/auth/forgot-password"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 self-start rounded-full border border-light-outline-variant px-5 text-label-md font-semibold text-deep-charcoal transition-colors hover:border-deep-charcoal sm:self-auto"
          >
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            <span>Reset Password</span>
          </Link>
        </div>
      </section>

      {/* Notifications & Privacy (local preference preview) */}
      <section className="space-y-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 lg:p-8">
        <div>
          <h2 className="text-title-lg font-semibold text-deep-charcoal">
            Notifications &amp; Privacy
          </h2>
          <p className="text-body-sm text-light-on-surface-variant">
            Preferences below are stored locally in this browser until notification
            APIs are added.
          </p>
        </div>

        <div className="divide-y divide-light-surface-container-low">
          {(
            [
              {
                key: "orderUpdates",
                title: "Order & Delivery Updates",
                description: "Receive simulated order status and delivery notifications.",
              },
              {
                key: "promotionalOffers",
                title: "Promotional Offers & Drops",
                description: "Early access to seasonal sales and new arrivals.",
              },
              {
                key: "personalizedRecommendations",
                title: "Personalized Recommendations",
                description: "Allow ShopSphere to tailor product suggestions.",
              },
            ] as const
          ).map((item) => (
            <label
              key={item.key}
              className="flex cursor-pointer items-center justify-between gap-4 py-4 first:pt-2 last:pb-0"
            >
              <div>
                <p className="text-title-md font-semibold text-deep-charcoal">
                  {item.title}
                </p>
                <p className="text-body-sm text-light-on-surface-variant">
                  {item.description}
                </p>
              </div>
              <input
                type="checkbox"
                checked={preferences[item.key]}
                onChange={(event) =>
                  updatePreferences({ [item.key]: event.target.checked })
                }
                className="h-5 w-5 shrink-0 rounded-[4px] border-light-outline accent-electric-blue focus-visible:ring-2 focus-visible:ring-electric-blue"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Sign Out Card */}
      <section className="space-y-3 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-title-md font-semibold text-deep-charcoal">
              Sign out of your account
            </h2>
            <p className="text-body-sm text-light-on-surface-variant">
              Revokes your server refresh session and clears authentication cookies.
            </p>
          </div>
          <button
            type="button"
            disabled={isSigningOut}
            onClick={handleSignOut}
            className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-full border border-light-error px-5 py-2 text-label-md font-semibold text-light-error transition-colors hover:bg-light-error-container/60 disabled:opacity-60 sm:self-auto"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>{isSigningOut ? "Signing Out..." : "Log Out"}</span>
          </button>
        </div>

        {logoutError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-[8px] border border-light-error/30 bg-light-error-container/50 p-3 text-body-sm text-light-on-error-container"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{logoutError}</span>
          </div>
        )}
      </section>
    </div>
  );
}
