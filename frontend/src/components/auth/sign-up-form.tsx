"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { ApiError, getApiErrorMessage } from "@/lib/api-client";
import {
  getPasswordStrength,
  sanitizeReturnPath,
  validateSignUp,
  type FieldErrors,
  type SignUpPayload,
} from "@/lib/auth";
import { useAuth } from "./auth-provider";
import {
  AuthInput,
  PasswordInput,
  PasswordStrengthMeter,
} from "./auth-fields";

export function SignUpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { register } = useAuth();

  const rawReturn = searchParams.get("returnTo") ?? searchParams.get("next");
  const safeReturnTo = sanitizeReturnPath(rawReturn, "/account");
  const returnQuery = rawReturn
    ? `?returnTo=${encodeURIComponent(safeReturnTo)}`
    : "";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [errors, setErrors] = useState<FieldErrors<SignUpPayload>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const validationErrors = validateSignUp({
      fullName,
      email,
      phone,
      password,
      confirmPassword,
      acceptedTerms,
    });

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setSubmitError(null);
      return;
    }

    setErrors({});
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      await register({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        password,
        acceptedTerms,
      });
      setPassword("");
      setConfirmPassword("");
      router.replace(safeReturnTo);
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) {
        setErrors({
          fullName: err.fieldErrors.fullName?.[0],
          email: err.fieldErrors.email?.[0],
          phone: err.fieldErrors.phone?.[0],
          password: err.fieldErrors.password?.[0],
        });
      }
      setSubmitError(
        getApiErrorMessage(err, "Unable to create your account. Please try again."),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <h1 className="text-headline-md font-semibold text-deep-charcoal">
          Create your account
        </h1>
        <p className="text-body-md text-light-on-surface-variant">
          Join ShopSphere for faster checkout and order tracking.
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
          id="signup-fullName"
          label="Full name"
          autoComplete="name"
          placeholder="Elena Martinez"
          value={fullName}
          error={errors.fullName}
          onChange={(value) => {
            setFullName(value);
            if (errors.fullName) {
              setErrors((prev) => ({ ...prev, fullName: undefined }));
            }
          }}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <AuthInput
            id="signup-email"
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="elena@example.com"
            value={email}
            error={errors.email}
            onChange={(value) => {
              setEmail(value);
              if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
            }}
          />

          <AuthInput
            id="signup-phone"
            label="Mobile number"
            type="tel"
            autoComplete="tel"
            placeholder="+1 (415) 555-0192"
            value={phone}
            error={errors.phone}
            onChange={(value) => {
              setPhone(value);
              if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
            }}
          />
        </div>

        <div className="space-y-2">
          <PasswordInput
            id="signup-password"
            label="Password"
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
          id="signup-confirmPassword"
          label="Confirm password"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          value={confirmPassword}
          error={errors.confirmPassword}
          onChange={(value) => {
            setConfirmPassword(value);
            if (errors.confirmPassword) {
              setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
            }
          }}
        />

        <div className="space-y-1.5">
          <label className="flex cursor-pointer items-start gap-2.5 text-body-sm text-light-on-surface-variant">
            <input
              id="signup-terms"
              type="checkbox"
              checked={acceptedTerms}
              aria-invalid={errors.acceptedTerms ? "true" : undefined}
              aria-describedby={errors.acceptedTerms ? "signup-terms-error" : undefined}
              onChange={(event) => {
                setAcceptedTerms(event.target.checked);
                if (errors.acceptedTerms) {
                  setErrors((prev) => ({ ...prev, acceptedTerms: undefined }));
                }
              }}
              className="mt-0.5 h-4 w-4 shrink-0 rounded-[4px] border-light-outline accent-electric-blue focus-visible:ring-2 focus-visible:ring-electric-blue"
            />
            <span>
              I agree to the{" "}
              <Link
                href="/legal/terms"
                className="font-medium text-electric-blue hover:underline"
              >
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link
                href="/legal/privacy"
                className="font-medium text-electric-blue hover:underline"
              >
                Privacy Policy
              </Link>
              .
            </span>
          </label>
          {errors.acceptedTerms && (
            <p
              id="signup-terms-error"
              role="alert"
              className="text-body-sm text-light-error"
            >
              {errors.acceptedTerms}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-electric-blue px-6 text-label-lg font-semibold text-light-on-primary transition-opacity duration-150 ease-out hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue focus-visible:ring-offset-2 disabled:opacity-60"
        >
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>{isSubmitting ? "Creating account..." : "Create account"}</span>
        </button>
      </form>

      <p className="border-t border-light-outline-variant pt-5 text-center text-body-md text-light-on-surface-variant">
        Already have an account?{" "}
        <Link
          href={`/auth/sign-in${returnQuery}`}
          className="font-semibold text-electric-blue hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
