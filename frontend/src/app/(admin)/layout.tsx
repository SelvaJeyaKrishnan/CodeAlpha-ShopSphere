import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminProvider, AdminShell } from "@/components/admin";
import { RequireAdmin } from "@/components/auth";

export const metadata: Metadata = {
  title: {
    default: "Admin Console | ShopSphere",
    template: "%s | ShopSphere Admin",
  },
  description:
    "ShopSphere Admin Management Suite (protected by authenticated RBAC).",
  robots: {
    index: false,
    follow: false,
  },
};

/**
 * Admin Management Suite route group layout (`/admin/*`).
 * Protected by RequireAdmin (`store_admin` | `ops_manager`); backend RBAC remains authoritative.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAdmin>
      <AdminProvider>
        <div data-shell="admin">
          <AdminShell>{children}</AdminShell>
        </div>
      </AdminProvider>
    </RequireAdmin>
  );
}
