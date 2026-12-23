"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { ApiError, getApiErrorMessage } from "@/lib/api-client";
import {
  sanitizeReturnPath,
  validateSignIn,
  type FieldErrors,
  type SignInPayload,
} from "@/lib/auth";
import { useAuth } from "./auth-provider";
import { AuthInput, PasswordInput } from "./auth-fields";

export function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, isAuthenticated, isLoading: isAuthLoading } = useAuth();

  const rawReturn = searchParams.get("returnTo") ?? searchParams.get("next");
  const safeReturnTo = sanitizeReturnPath(rawReturn, "/account");
  const returnQuery = rawReturn
    ? `?returnTo=${encodeURIComponent(safeReturnTo)}`
    : "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState<FieldErrors<SignInPayload>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated) {
      router.replace(safeReturnTo);
    }
  }, [isAuthLoading, isAuthenticated, router, safeReturnTo]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const validationErrors = validateSignIn({ email, password, rememberMe });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setSubmitError(null);
      return;
    }

    setErrors({});
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      await login({ email: email.trim(), password });
      setPassword("");
      router.replace(safeReturnTo);
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) {
        setErrors({
          email: err.fieldErrors.email?.[0],
          password: err.fieldErrors.password?.[0],
        });
      }
      setSubmitError(getApiErrorMessage(err, "Unable to sign in. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-headline-md font-semibold text-deep-charcoal">
          Sign in
        </h1>
        <p className="text-body-md text-light-on-surface-variant">
          Welcome back. Enter your details to access your account.
        </p>
      </div>

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[8px] border border-light-error/30 bg-light-error-container/60 p-3.5 text-body-sm text-light-on-error-container"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{submitError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <AuthInput
          id="signin-email"
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="elena.martinez@example.com"
          value={email}
          error={errors.email}
          onChange={(value) => {
            setEmail(value);
            if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
          }}
        />

        <PasswordInput
          id="signin-password"
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          error={errors.password}
          onChange={(value) => {
            setPassword(value);
            if (errors.password) {
              setErrors((prev) => ({ ...prev, password: undefined }));
            }
          }}
          labelAction={
            <Link
              href={`/auth/forgot-password${returnQuery}`}
              className="text-label-md font-medium text-electric-blue hover:underline"
            >
              Forgot password?
            </Link>
          }
        />

        <label className="flex cursor-pointer items-center gap-2.5 text-body-md text-light-on-surface-variant">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(event) => setRememberMe(event.target.checked)}
            className="h-4 w-4 rounded-[4px] border-light-outline accent-electric-blue focus-visible:ring-2 focus-visible:ring-electric-blue"
          />
          <span>Remember me for 30 days</span>
        </label>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-electric-blue px-6 text-label-lg font-semibold text-light-on-primary transition-opacity duration-150 ease-out hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue focus-visible:ring-offset-2 disabled:opacity-60"
        >
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>{isSubmitting ? "Signing in..." : "Sign in"}</span>
        </button>
      </form>

      <p className="border-t border-light-outline-variant pt-5 text-center text-body-md text-light-on-surface-variant">
        New to ShopSphere?{" "}
        <Link
          href={`/auth/sign-up${returnQuery}`}
          className="font-semibold text-electric-blue hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
