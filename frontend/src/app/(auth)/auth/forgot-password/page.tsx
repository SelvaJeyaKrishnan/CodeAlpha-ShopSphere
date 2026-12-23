import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell, ForgotPasswordForm } from "@/components/auth";

export const metadata: Metadata = {
  title: "Forgot Password",
  description: "Request password reset instructions for your ShopSphere account.",
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell backHref="/auth/sign-in" backLabel="Back to Sign In">
      <Suspense fallback={<div className="h-64 animate-pulse rounded bg-warm-ivory" />}>
        <ForgotPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
