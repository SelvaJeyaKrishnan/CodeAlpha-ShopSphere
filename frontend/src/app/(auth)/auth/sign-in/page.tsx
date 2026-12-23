import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell, SignInForm } from "@/components/auth";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your ShopSphere account.",
};

export default function SignInPage() {
  return (
    <AuthShell backHref="/" backLabel="Back to Store">
      <Suspense fallback={<div className="h-80 animate-pulse rounded bg-warm-ivory" />}>
        <SignInForm />
      </Suspense>
    </AuthShell>
  );
}
