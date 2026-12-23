import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell, SignUpForm } from "@/components/auth";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Create a ShopSphere customer account.",
};

export default function SignUpPage() {
  return (
    <AuthShell backHref="/" backLabel="Back to Store">
      <Suspense fallback={<div className="h-96 animate-pulse rounded bg-warm-ivory" />}>
        <SignUpForm />
      </Suspense>
    </AuthShell>
  );
}
