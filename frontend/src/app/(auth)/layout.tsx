import type { ReactNode } from "react";

/**
 * Isolated Authentication route group layout (`/auth/*`).
 * Intentionally excludes the storefront mega-header, footer, and mobile bottom nav,
 * matching Google Stitch authentication references.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
