"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  Heart,
  Info,
  LayoutGrid,
  LogOut,
  MapPin,
  Package,
  Settings,
  ShoppingBag,
  User,
} from "lucide-react";
import { useAuth } from "@/components/auth";
import { useStorefront } from "@/components/storefront";
import { getInitials } from "@/data/account";

const ACCOUNT_NAV_ITEMS = [
  { label: "Account Overview", shortLabel: "Overview", href: "/account", icon: LayoutGrid },
  { label: "Profile Management", shortLabel: "Profile", href: "/account/profile", icon: User },
  { label: "Order History", shortLabel: "Orders", href: "/account/orders", icon: Package },
  { label: "Saved Addresses", shortLabel: "Addresses", href: "/account/addresses", icon: MapPin },
  { label: "Account Settings", shortLabel: "Settings", href: "/account/settings", icon: Settings },
] as const;

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/account") return pathname === "/account";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AccountShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { cartCount, wishlistIds } = useStorefront();
  const { user, logout } = useAuth();
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const displayName = user?.fullName ?? "Customer";
  const displayEmail = user?.email ?? "";
  const initials = getInitials(displayName);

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
    <div className="flex min-h-screen flex-col bg-warm-ivory text-deep-charcoal">
      {/* Compact Account Top Header */}
      <header className="sticky top-0 z-40 border-b border-light-outline-variant bg-light-surface-container-lowest">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 md:px-8 lg:px-page-margin">
          <div className="flex items-center gap-6 lg:gap-8">
            <Link
              href="/"
              className="inline-flex shrink-0 items-center gap-2 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-sm bg-electric-blue text-light-on-primary">
                <ShoppingBag className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <span className="text-title-lg font-semibold tracking-tight text-deep-charcoal">
                SHOPSPHERE
              </span>
            </Link>

            <nav aria-label="Store links" className="hidden items-center gap-6 md:flex">
              <Link
                href="/"
                className="text-label-lg font-semibold text-light-on-surface-variant transition-colors hover:text-deep-charcoal"
              >
                Home
              </Link>
              <Link
                href="/shop"
                className="text-label-lg font-semibold text-light-on-surface-variant transition-colors hover:text-deep-charcoal"
              >
                Shop
              </Link>
              <Link
                href="/shop?filter=deals"
                className="text-label-lg font-semibold text-light-on-surface-variant transition-colors hover:text-deep-charcoal"
              >
                Deals
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/account"
              aria-current="page"
              className="inline-flex items-center gap-1.5 rounded-full bg-light-primary-container px-3 py-1.5 text-label-md font-semibold text-electric-blue"
            >
              <User className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Account</span>
            </Link>

            <Link
              href="/account#wishlist"
              aria-label={`Wishlist with ${wishlistIds.length} saved items`}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-deep-charcoal transition-colors hover:bg-light-surface-container-low"
            >
              <Heart className="h-5 w-5" aria-hidden="true" />
              {wishlistIds.length > 0 && (
                <span className="absolute right-0.5 top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-deep-charcoal px-1 text-[10px] font-semibold leading-none text-light-on-secondary tabular-nums">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <Link
              href="/cart"
              aria-label={`Shopping bag with ${cartCount} items`}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-deep-charcoal transition-colors hover:bg-light-surface-container-low"
            >
              <ShoppingBag className="h-5 w-5" aria-hidden="true" />
              <span className="absolute right-0 top-0 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-electric-blue px-1 text-[11px] font-semibold leading-none text-light-on-primary tabular-nums">
                {cartCount}
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <div className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 px-4 py-5 md:px-8 lg:space-y-6 lg:px-page-margin lg:py-8">
        {/* Authenticated Session Note */}
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest px-4 py-2.5 text-body-sm text-light-on-surface-variant"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-electric-blue" aria-hidden="true" />
          <p>
            Signed in as{" "}
            <span className="font-semibold text-deep-charcoal">{displayEmail}</span>.
            Account profile, orders, saved addresses, cart, and wishlist are connected
            to the ShopSphere API.
          </p>
        </div>

        {/* Mobile Horizontal Account Tabs */}
        <nav
          aria-label="Account navigation"
          className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:hidden"
        >
          {ACCOUNT_NAV_ITEMS.map(({ shortLabel, href, icon: Icon }) => {
            const active = isRouteActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-electric-blue px-3.5 py-2 text-label-md font-semibold text-light-on-primary"
                    : "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-3.5 py-2 text-label-md font-medium text-deep-charcoal"
                }
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{shortLabel}</span>
              </Link>
            );
          })}
        </nav>

        {/* Desktop Split: Sidebar + Active Account View */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Desktop Persistent Account Sidebar */}
          <aside
            aria-label="Account sidebar"
            className="hidden space-y-5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 lg:sticky lg:top-24 lg:col-span-3 lg:block"
          >
            <div className="flex items-center gap-3 border-b border-light-outline-variant pb-4">
              <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-light-primary-container text-label-lg font-semibold text-electric-blue">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-title-md font-semibold text-deep-charcoal">
                  {displayName}
                </p>
                <p className="truncate text-body-sm text-light-on-surface-variant">
                  {displayEmail}
                </p>
              </div>
            </div>

            <nav aria-label="Account sections" className="space-y-1">
              {ACCOUNT_NAV_ITEMS.map(({ label, href, icon: Icon }) => {
                const active = isRouteActive(pathname, href);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={
                      active
                        ? "flex items-center gap-2.5 rounded-[8px] bg-light-primary-container px-3 py-2.5 text-label-lg font-semibold text-electric-blue"
                        : "flex items-center gap-2.5 rounded-[8px] px-3 py-2.5 text-label-lg font-medium text-light-on-surface-variant transition-colors hover:bg-warm-ivory hover:text-deep-charcoal"
                    }
                  >
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    <span>{label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="border-t border-light-outline-variant pt-4">
              <button
                type="button"
                disabled={isSigningOut}
                onClick={handleSignOut}
                className="flex w-full items-center gap-2.5 rounded-[8px] px-3 py-2 text-label-lg font-semibold text-light-error transition-colors hover:bg-light-error-container/50 disabled:opacity-60"
              >
                <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
                <span>{isSigningOut ? "Signing Out..." : "Sign Out"}</span>
              </button>

              {logoutError && (
                <div
                  role="alert"
                  className="mt-2.5 rounded-[8px] border border-light-error/30 bg-light-error-container/50 p-3 text-body-sm text-light-on-error-container"
                >
                  {logoutError}
                </div>
              )}
            </div>
          </aside>

          {/* Active Route View */}
          <main className="min-w-0 lg:col-span-9">{children}</main>
        </div>
      </div>

      {/* Compact Account Footer (Stitch Parity) */}
      <footer className="mt-12 border-t border-dark-outline-variant bg-surface-dark text-on-surface-dark">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-4 px-4 py-7 sm:flex-row md:px-8 lg:px-page-margin">
          <Link
            href="/"
            className="text-label-lg font-semibold tracking-tight text-on-surface-dark"
          >
            SHOPSPHERE
          </Link>
          <div className="flex flex-wrap items-center justify-center gap-4 text-body-sm text-dark-on-surface-variant">
            <Link href="/legal/terms" className="hover:text-on-surface-dark">
              Terms of Service
            </Link>
            <span aria-hidden="true">·</span>
            <Link href="/legal/privacy" className="hover:text-on-surface-dark">
              Privacy Policy
            </Link>
            <span aria-hidden="true">·</span>
            <span>© 2026 ShopSphere. All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
