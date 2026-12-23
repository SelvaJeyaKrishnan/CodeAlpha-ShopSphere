"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { getApiErrorMessage } from "@/lib/api-client";
import {
  sanitizeReturnPath,
  validateForgotPassword,
  type FieldErrors,
  type ForgotPasswordPayload,
} from "@/lib/auth";
import { authService } from "@/services/auth.service";
import { AuthInput, PrototypeBanner } from "./auth-fields";

export function ForgotPasswordForm() {
  const searchParams = useSearchParams();
  const rawReturn = searchParams.get("returnTo") ?? searchParams.get("next");
  const safeReturnTo = sanitizeReturnPath(rawReturn, "/account");
  const returnQuery = rawReturn
    ? `?returnTo=${encodeURIComponent(safeReturnTo)}`
    : "";

  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<FieldErrors<ForgotPasswordPayload>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<{
    message: string;
    emailDeliveryConfigured: boolean;
  } | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const validationErrors = validateForgotPassword({ email });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setSubmitError(null);
      return;
    }

    setErrors({});
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const response = await authService.forgotPassword({ email: email.trim() });
      setResult(response);
    } catch (err) {
      setSubmitError(
        getApiErrorMessage(err, "Unable to process password recovery right now."),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (result) {
    return (
      <div className="space-y-6 text-center">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-light-success-container text-light-success">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h1 className="text-headline-md font-semibold text-deep-charcoal">
            Request received
          </h1>
          <p className="text-body-md text-light-on-surface-variant text-pretty">
            {result.message}
          </p>
        </div>

        {!result.emailDeliveryConfigured && (
          <PrototypeBanner message="Email delivery is not configured on the backend yet (emailDeliveryConfigured: false). A reset token was created safely in the database for matching accounts, but no email was sent." />
        )}

        <div className="space-y-3">
          <Link
            href={`/auth/reset-password${returnQuery}`}
            className="inline-flex h-11 w-full items-center justify-center rounded-full bg-electric-blue px-6 text-label-lg font-semibold text-light-on-primary transition-opacity hover:opacity-90"
          >
            Enter Reset Token
          </Link>

          <button
            type="button"
            onClick={() => {
              setResult(null);
              setSubmitError(null);
            }}
            className="inline-flex h-11 w-full items-center justify-center rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-6 text-label-lg font-semibold text-deep-charcoal transition-colors hover:border-deep-charcoal"
          >
            Try a different email
          </button>
        </div>

        <p className="border-t border-light-outline-variant pt-5 text-body-md">
          <Link
            href={`/auth/sign-in${returnQuery}`}
            className="font-semibold text-electric-blue hover:underline"
          >
            Return to Sign In
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] bg-light-primary-container text-electric-blue">
        <KeyRound className="h-5 w-5" aria-hidden="true" />
      </div>

      <div className="space-y-1.5">
        <h1 className="text-headline-md font-semibold text-deep-charcoal">
          Forgot password?
        </h1>
        <p className="text-body-md text-light-on-surface-variant">
          Enter your email address to prepare a secure one-time password reset.
        </p>
      </div>

      <PrototypeBanner message="Email delivery is not configured yet in this environment. Submitting prepares a hashed reset token without sending an email." />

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
          id="forgot-email"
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

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-electric-blue px-6 text-label-lg font-semibold text-light-on-primary transition-opacity duration-150 ease-out hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue focus-visible:ring-offset-2 disabled:opacity-60"
        >
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>{isSubmitting ? "Submitting..." : "Send reset instructions"}</span>
        </button>
      </form>

      <p className="border-t border-light-outline-variant pt-5 text-center text-body-md">
        <Link
          href={`/auth/sign-in${returnQuery}`}
          className="font-semibold text-electric-blue hover:underline"
        >
          Return to Sign In
        </Link>
      </p>
    </div>
  );
}
