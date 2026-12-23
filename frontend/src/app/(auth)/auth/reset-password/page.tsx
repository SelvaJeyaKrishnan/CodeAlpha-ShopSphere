import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell, ResetPasswordForm } from "@/components/auth";

export const metadata: Metadata = {
  title: "Reset Password",
  description: "Set a new password for your ShopSphere account.",
};

export default function ResetPasswordPage() {
  return (
    <AuthShell backHref="/auth/sign-in" backLabel="Sign In">
      <Suspense fallback={<div className="h-72 animate-pulse rounded bg-warm-ivory" />}>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
