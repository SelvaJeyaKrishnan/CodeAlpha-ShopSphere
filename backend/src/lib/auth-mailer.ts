import { env, isEmailDeliveryConfigured } from "../config/env.js";
import { sendPasswordResetEmail } from "../services/email.service.js";

export interface PasswordResetEmailMessage {
  to: string;
  token: string;
  expiresAt: Date;
}

export interface PasswordResetMailer {
  sendPasswordReset(message: PasswordResetEmailMessage): Promise<void>;
}

/**
 * Honest fallback mailer when Resend environment variables are not configured.
 * Never claims an email was delivered and never prints raw reset tokens or URLs to logs.
 */
const noopMailer: PasswordResetMailer = {
  async sendPasswordReset(message: PasswordResetEmailMessage): Promise<void> {
    if (env.NODE_ENV === "development") {
      console.info(
        `[ShopSphere Auth] Password reset token created (expires ${message.expiresAt.toISOString()}). Resend is not configured; no email was sent and raw token was suppressed.`,
      );
    }
  },
};

const resendMailer: PasswordResetMailer = {
  async sendPasswordReset(message: PasswordResetEmailMessage): Promise<void> {
    await sendPasswordResetEmail(message);
  },
};

let overrideMailer: PasswordResetMailer | null = null;

export function getPasswordResetMailer(): PasswordResetMailer {
  if (overrideMailer) {
    return overrideMailer;
  }
  return isEmailDeliveryConfigured() ? resendMailer : noopMailer;
}

/** Allows automated tests to inject delivery behavior without sending real emails. */
export function setPasswordResetMailer(mailer: PasswordResetMailer): void {
  overrideMailer = mailer;
}

export function resetPasswordResetMailer(): void {
  overrideMailer = null;
}
