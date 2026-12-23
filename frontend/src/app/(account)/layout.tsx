import type { ReactNode } from "react";
import { AccountProvider, AccountShell } from "@/components/account";
import { RequireAuth } from "@/components/auth";
import { StorefrontProvider, ToastBanner } from "@/components/storefront";

/**
 * Isolated Customer Account route group layout (`/account/*`).
 * Protected by RequireAuth (client UX redirect); backend APIs enforce authoritative auth.
 */
export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAuth>
      <StorefrontProvider>
        <AccountProvider>
          <AccountShell>{children}</AccountShell>
          <ToastBanner />
        </AccountProvider>
      </StorefrontProvider>
    </RequireAuth>
  );
}
