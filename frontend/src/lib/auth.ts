/**
 * Pure authentication validation, password-strength, and safe-redirect helpers.
 * Kept strictly separate from UI components so Phase 3 can wire forms straight
 * to the Express API (`/api/v1/auth/*`) using HTTP-only JWT cookies.
 *
 * Security notes:
 * - Never store plaintext passwords in localStorage or sessionStorage.
 * - Never fabricate access tokens or claim authenticated sessions in prototype mode.
 */

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PHONE_PATTERN = /^[+\d\s().-]{7,20}$/;

export interface SignInPayload {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface SignUpPayload {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  acceptedTerms: boolean;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  password: string;
  confirmPassword: string;
}

export type FieldErrors<T> = Partial<Record<keyof T, string>>;

export type PasswordStrengthLevel = 0 | 1 | 2 | 3 | 4;

export interface PasswordStrengthResult {
  score: PasswordStrengthLevel;
  label: string;
  hasMinLength: boolean;
  hasLetter: boolean;
  hasNumber: boolean;
  hasSymbol: boolean;
}

/**
 * Guards against open-redirect vulnerabilities on `?returnTo=` / `?next=`.
 * Permits only single-leading-slash relative paths outside `/auth/*`.
 */
export function sanitizeReturnPath(
  raw: string | null | undefined,
  fallback = "/",
): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.includes("://") ||
    trimmed.includes("\\") ||
    trimmed.toLowerCase().startsWith("/auth")
  ) {
    return fallback;
  }
  return trimmed;
}

export function getPasswordStrength(password: string): PasswordStrengthResult {
  const hasMinLength = password.length >= 8;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);

  if (!password) {
    return {
      score: 0,
      label: "Password strength",
      hasMinLength,
      hasLetter,
      hasNumber,
      hasSymbol,
    };
  }

  let score = 0;
  if (hasMinLength) score += 1;
  if (hasLetter) score += 1;
  if (hasNumber) score += 1;
  if (hasSymbol) score += 1;

  const clamped = Math.min(4, Math.max(1, score)) as PasswordStrengthLevel;
  const labels: Record<PasswordStrengthLevel, string> = {
    0: "Use 8+ chars, number & symbol",
    1: "Weak password",
    2: "Fair password",
    3: "Good password",
    4: "Strong password",
  };

  return {
    score: clamped,
    label: labels[clamped],
    hasMinLength,
    hasLetter,
    hasNumber,
    hasSymbol,
  };
}

export function validateSignIn(payload: SignInPayload): FieldErrors<SignInPayload> {
  const errors: FieldErrors<SignInPayload> = {};
  const email = payload.email.trim();

  if (!email) {
    errors.email = "Please enter your email address.";
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!payload.password) {
    errors.password = "Please enter your password.";
  } else if (payload.password.length < 6) {
    errors.password = "Password must be at least 6 characters.";
  }

  return errors;
}

export function validateSignUp(payload: SignUpPayload): FieldErrors<SignUpPayload> {
  const errors: FieldErrors<SignUpPayload> = {};
  const email = payload.email.trim();
  const phone = payload.phone.trim();

  if (payload.fullName.trim().length < 2) {
    errors.fullName = "Please enter your full name.";
  }

  if (!email) {
    errors.email = "Please enter your email address.";
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!phone) {
    errors.phone = "Please enter your mobile number.";
  } else if (!PHONE_PATTERN.test(phone)) {
    errors.phone = "Please enter a valid mobile number.";
  }

  const strength = getPasswordStrength(payload.password);
  if (!payload.password) {
    errors.password = "Please create a password.";
  } else if (!strength.hasMinLength) {
    errors.password = "Password must be at least 8 characters long.";
  } else if (!strength.hasNumber || !strength.hasSymbol) {
    errors.password = "Include at least one number and one symbol.";
  }

  if (!payload.confirmPassword) {
    errors.confirmPassword = "Please confirm your password.";
  } else if (payload.confirmPassword !== payload.password) {
    errors.confirmPassword = "Passwords do not match.";
  }

  if (!payload.acceptedTerms) {
    errors.acceptedTerms =
      "You must agree to the Terms of Service and Privacy Policy.";
  }

  return errors;
}

export function validateForgotPassword(
  payload: ForgotPasswordPayload,
): FieldErrors<ForgotPasswordPayload> {
  const errors: FieldErrors<ForgotPasswordPayload> = {};
  const email = payload.email.trim();

  if (!email) {
    errors.email = "Please enter the email address associated with your account.";
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Please enter a valid email address.";
  }

  return errors;
}

export function validateResetPassword(
  payload: ResetPasswordPayload,
): FieldErrors<ResetPasswordPayload> {
  const errors: FieldErrors<ResetPasswordPayload> = {};
  const strength = getPasswordStrength(payload.password);

  if (!payload.password) {
    errors.password = "Please enter a new password.";
  } else if (!strength.hasMinLength) {
    errors.password = "Password must be at least 8 characters long.";
  } else if (!strength.hasNumber || !strength.hasSymbol) {
    errors.password = "Include at least one number and one symbol.";
  }

  if (!payload.confirmPassword) {
    errors.confirmPassword = "Please confirm your new password.";
  } else if (payload.confirmPassword !== payload.password) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return errors;
}
