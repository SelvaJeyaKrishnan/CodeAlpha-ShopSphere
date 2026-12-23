"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  BarChart3,
  CheckCircle2,
  FolderTree,
  Info,
  LayoutGrid,
  LogOut,
  Menu,
  Package,
  Settings,
  Shield,
  ShoppingBag,
  ShoppingCart,
  User,
  Users,
  Warehouse,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth";
import { getInitials } from "@/data/account";
import { useAdmin } from "./admin-provider";
import { ConfirmDialog } from "./confirm-dialog";

const ADMIN_NAV_ITEMS = [
  { label: "Overview", href: "/admin", icon: LayoutGrid },
  { label: "Products", href: "/admin/products", icon: Package },
  { label: "Categories", href: "/admin/categories", icon: FolderTree },
  { label: "Orders", href: "/admin/orders", icon: ShoppingCart },
  { label: "Customers", href: "/admin/customers", icon: Users },
  { label: "Inventory", href: "/admin/inventory", icon: Warehouse },
  { label: "Analytics", href: "/admin/analytics", icon: BarChart3 },
  { label: "Settings", href: "/admin/settings", icon: Settings },
  { label: "Admin Profile", href: "/admin/profile", icon: User },
] as const;

function isNavActive(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function getPageTitle(pathname: string): string {
  if (pathname === "/admin") return "Store Overview";
  if (pathname.startsWith("/admin/products/new")) return "Add Product";
  if (pathname.includes("/edit")) return "Edit Product";
  if (pathname.startsWith("/admin/products")) return "Product Management";
  if (pathname.startsWith("/admin/categories")) return "Category Management";
  if (pathname.startsWith("/admin/orders/")) return "Order Details";
  if (pathname.startsWith("/admin/orders")) return "Order Management";
  if (pathname.startsWith("/admin/customers")) return "Customer Directory";
  if (pathname.startsWith("/admin/inventory")) return "Inventory Control";
  if (pathname.startsWith("/admin/analytics")) return "Analytics & Revenue";
  if (pathname.startsWith("/admin/settings")) return "Store Settings";
  if (pathname.startsWith("/admin/profile")) return "Admin Profile";
  return "Admin Console";
}

function SidebarContent({
  pathname,
  roleLabel,
  onNavigate,
  onLogoutClick,
}: {
  pathname: string;
  roleLabel: string;
  onNavigate?: () => void;
  onLogoutClick: () => void;
}) {
  return (
    <div className="flex h-full flex-col justify-between bg-surface-dark text-on-surface-dark">
      <div>
        {/* Brand */}
        <div className="flex h-16 items-center gap-2.5 border-b border-dark-outline-variant px-5">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-electric-blue text-light-on-primary">
            <ShoppingBag className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-title-md font-semibold tracking-tight text-on-surface-dark">
              SHOPSPHERE
            </p>
            <p className="truncate text-[11px] text-dark-on-surface-variant">
              Admin Console
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Admin navigation" className="space-y-1 p-3">
          {ADMIN_NAV_ITEMS.map(({ label, href, icon: Icon }) => {
            const active = isNavActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? "flex items-center gap-3 rounded-[8px] bg-electric-blue px-3.5 py-2.5 text-label-lg font-semibold text-light-on-primary"
                    : "flex items-center gap-3 rounded-[8px] px-3.5 py-2.5 text-label-lg font-medium text-dark-on-surface-variant transition-colors hover:bg-white/5 hover:text-on-surface-dark"
                }
              >
                <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer Role + Logout */}
      <div className="space-y-1 border-t border-dark-outline-variant p-3">
        <div className="flex items-center gap-2.5 px-3.5 py-2 text-body-sm text-dark-on-surface-variant">
          <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{roleLabel}</span>
        </div>
        <button
          type="button"
          onClick={onLogoutClick}
          className="flex w-full items-center gap-2.5 rounded-[8px] px-3.5 py-2.5 text-label-lg font-medium text-dark-on-surface-variant transition-colors hover:bg-white/5 hover:text-on-surface-dark"
        >
          <LogOut className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { profile, toast, dismissToast, showToast } = useAdmin();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);

  const displayName = user?.fullName ?? profile.fullName;
  const roleLabel =
    user?.role === "ops_manager"
      ? "Operations Manager"
      : user?.role === "store_admin"
        ? "Store Admin"
        : profile.roleLabel;
  const initials = getInitials(displayName);
  const pageTitle = getPageTitle(pathname);

  useEffect(() => {
    if (!drawerOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setDrawerOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  return (
    <div className="flex min-h-screen bg-warm-ivory text-deep-charcoal">
      {/* Desktop Fixed Dark Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        <SidebarContent
          pathname={pathname}
          roleLabel={roleLabel}
          onLogoutClick={() => setLogoutOpen(true)}
        />
      </aside>

      {/* Mobile Slide-In Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Admin navigation menu"
            className="fixed inset-0 z-50 flex lg:hidden"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-surface-dark/60"
              aria-hidden="true"
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
              className="relative h-full w-64 max-w-[82vw] shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close admin menu"
                className="absolute right-3 top-4 z-10 inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-dark-on-surface-variant hover:bg-white/10 hover:text-on-surface-dark"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
              <SidebarContent
                pathname={pathname}
                roleLabel={roleLabel}
                onNavigate={() => setDrawerOpen(false)}
                onLogoutClick={() => {
                  setDrawerOpen(false);
                  setLogoutOpen(true);
                }}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Right Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top White Admin Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-light-outline-variant bg-light-surface-container-lowest px-4 md:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open admin navigation"
              aria-expanded={drawerOpen}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-light-outline-variant text-deep-charcoal hover:bg-light-surface-container-low lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <h1 className="truncate text-title-md font-semibold text-deep-charcoal sm:text-title-lg">
              {pageTitle}
            </h1>
          </div>

          <Link
            href="/admin/profile"
            className="flex shrink-0 items-center gap-2.5 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-warm-ivory"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-electric-blue text-label-sm font-semibold text-light-on-primary">
              {initials}
            </span>
            <span className="hidden text-left sm:block">
              <span className="block text-label-md font-semibold leading-tight text-deep-charcoal">
                {displayName}
              </span>
              <span className="block text-[11px] leading-tight text-light-on-surface-variant">
                {roleLabel}
              </span>
            </span>
          </Link>
        </header>

        {/* Honest Prototype Disclosure Strip */}
        <div
          role="note"
          className="flex items-start gap-2 border-b border-light-outline-variant bg-light-primary-container/50 px-4 py-2 text-body-sm text-light-on-primary-container md:px-6 lg:px-8"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-electric-blue" aria-hidden="true" />
          <p>
            <span className="font-semibold">Admin Session Active:</span> Authentication,
            RBAC, products, categories, inventory, orders, customers, analytics, store
            settings, and profile editing are connected to the live ShopSphere API.
          </p>
        </div>

        {/* Main Workspace */}
        <main className="mx-auto w-full max-w-[1360px] flex-1 p-4 md:p-6 lg:p-8">
          {children}
        </main>
      </div>

      {/* Logout Confirmation Dialog */}
      <ConfirmDialog
        open={logoutOpen}
        title="Sign Out of Admin Console?"
        description="This will revoke your server refresh session and clear your HTTP-only authentication cookies."
        confirmLabel="Sign Out"
        cancelLabel="Stay in Console"
        destructive={false}
        onCancel={() => setLogoutOpen(false)}
        onConfirm={async () => {
          setLogoutOpen(false);
          const result = await logout();
          if (result.ok) {
            router.replace("/");
          } else {
            showToast(result.error ?? "Unable to sign out right now.");
          }
        }}
      />

      {/* Admin Toast */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-6 right-4 z-50 flex justify-end sm:right-6"
      >
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              role="status"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.2 }}
              className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-dark-outline-variant bg-surface-dark px-4 py-2.5 text-label-md text-on-surface-dark shadow-lg"
            >
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-champagne-gold"
                aria-hidden="true"
              />
              <span>{toast.text}</span>
              <button
                type="button"
                onClick={dismissToast}
                aria-label="Dismiss notification"
                className="ml-1 inline-flex h-5 w-5 items-center justify-center rounded-full text-dark-on-surface-variant hover:text-on-surface-dark"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
