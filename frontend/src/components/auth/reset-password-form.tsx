"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { getApiErrorMessage } from "@/lib/api-client";
import {
  getPasswordStrength,
  sanitizeReturnPath,
  validateResetPassword,
  type FieldErrors,
  type ResetPasswordPayload,
} from "@/lib/auth";
import { authService } from "@/services/auth.service";
import {
  AuthInput,
  PasswordInput,
  PasswordStrengthMeter,
} from "./auth-fields";

export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const rawReturn = searchParams.get("returnTo") ?? searchParams.get("next");
  const safeReturnTo = sanitizeReturnPath(rawReturn, "/account");
  const returnQuery = rawReturn
    ? `?returnTo=${encodeURIComponent(safeReturnTo)}`
    : "";

  const [token, setToken] = useState(searchParams.get("token") ?? "");
  const [tokenError, setTokenError] = useState<string | undefined>(undefined);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors<ResetPasswordPayload>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completeMessage, setCompleteMessage] = useState<string | null>(null);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const trimmedToken = token.trim();
    const validationErrors = validateResetPassword({ password, confirmPassword });
    const nextTokenError =
      trimmedToken.length < 16
        ? "Please provide a valid password reset token."
        : undefined;

    if (nextTokenError || Object.keys(validationErrors).length > 0) {
      setTokenError(nextTokenError);
      setErrors(validationErrors);
      setSubmitError(null);
      return;
    }

    setTokenError(undefined);
    setErrors({});
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const response = await authService.resetPassword({
        token: trimmedToken,
        password,
      });
      setPassword("");
      setConfirmPassword("");
      setCompleteMessage(response.message);
    } catch (err) {
      setSubmitError(
        getApiErrorMessage(err, "Invalid or expired password reset token."),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (completeMessage) {
    return (
      <div className="space-y-6 text-center">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-light-success-container text-light-success">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h1 className="text-headline-md font-semibold text-deep-charcoal">
            Password updated
          </h1>
          <p className="text-body-md text-light-on-surface-variant text-pretty">
            {completeMessage}
          </p>
        </div>

        <Link
          href={`/auth/sign-in${returnQuery}`}
          className="inline-flex h-11 w-full items-center justify-center rounded-full bg-electric-blue px-6 text-label-lg font-semibold text-light-on-primary transition-opacity hover:opacity-90"
        >
          Return to Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-headline-md font-semibold text-deep-charcoal">
          Set new password
        </h1>
        <p className="text-body-md text-light-on-surface-variant">
          Enter your reset token and choose a strong password of at least 8 characters.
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
          id="reset-token"
          label="Reset token"
          autoComplete="off"
          placeholder="Paste your one-time reset token"
          value={token}
          error={tokenError}
          onChange={(value) => {
            setToken(value);
            if (tokenError) setTokenError(undefined);
          }}
        />

        <div className="space-y-2">
          <PasswordInput
            id="reset-password"
            label="New password"
            autoComplete="new-password"
            placeholder="Create a strong password"
            value={password}
            error={errors.password}
            onChange={(value) => {
              setPassword(value);
              if (errors.password) {
                setErrors((prev) => ({ ...prev, password: undefined }));
              }
            }}
          />
          <PasswordStrengthMeter strength={strength} />
        </div>

        <PasswordInput
          id="reset-confirmPassword"
          label="Confirm new password"
          autoComplete="new-password"
          placeholder="Re-enter your new password"
          value={confirmPassword}
          error={errors.confirmPassword}
          onChange={(value) => {
            setConfirmPassword(value);
            if (errors.confirmPassword) {
              setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
            }
          }}
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-electric-blue px-6 text-label-lg font-semibold text-light-on-primary transition-opacity duration-150 ease-out hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue focus-visible:ring-offset-2 disabled:opacity-60"
        >
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>{isSubmitting ? "Resetting..." : "Reset password"}</span>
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
