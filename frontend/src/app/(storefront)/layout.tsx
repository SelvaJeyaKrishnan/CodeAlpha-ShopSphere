import type { ReactNode } from "react";
import {
  AnnouncementBar,
  MobileBottomNav,
  SiteFooter,
  SiteHeader,
  StorefrontProvider,
  ToastBanner,
} from "@/components/storefront";

/**
 * Customer Storefront route group layout.
 * Kept strictly separate from `(admin)` so customer and admin shells never share layout code.
 */
export default function StorefrontLayout({ children }: { children: ReactNode }) {
  return (
    <StorefrontProvider>
      <div className="flex min-h-screen flex-col bg-warm-ivory text-deep-charcoal">
        <AnnouncementBar />
        <SiteHeader />
        <div className="flex-1">{children}</div>
        <SiteFooter />
        <MobileBottomNav />
        <ToastBanner />
      </div>
    </StorefrontProvider>
  );
}
