import { Resend } from "resend";
import { env, requireEmailConfig } from "../config/env.js";

export interface EmailSendResult {
  id?: string | null;
}

export interface EmailSendError {
  message?: string;
  name?: string;
  statusCode?: number | null;
}

export interface ResendClientLike {
  emails: {
    send(payload: {
      from: string;
      to: string;
      subject: string;
      html: string;
      text: string;
    }): Promise<{ data: EmailSendResult | null; error: EmailSendError | null }>;
  };
}

const globalForResend = globalThis as unknown as {
  resendClient: ResendClientLike | undefined;
  resendApiKey: string | undefined;
};

let overrideClient: ResendClientLike | null = null;

function getResendClient(apiKey: string): ResendClientLike {
  if (overrideClient) {
    return overrideClient;
  }
  if (!globalForResend.resendClient || globalForResend.resendApiKey !== apiKey) {
    globalForResend.resendClient = new Resend(apiKey) as unknown as ResendClientLike;
    globalForResend.resendApiKey = apiKey;
  }
  return globalForResend.resendClient;
}

/** Allows unit/integration tests to inject a mock Resend client without real sends. */
export function setResendClient(client: ResendClientLike): void {
  overrideClient = client;
}

export function resetResendClient(): void {
  overrideClient = null;
}

export interface PasswordResetTemplateInput {
  frontendAppUrl: string;
  token: string;
  expiresInMinutes: number;
}

export function buildPasswordResetEmailContent(
  input: PasswordResetTemplateInput,
): { subject: string; html: string; text: string; resetUrl: string } {
  const baseUrl = input.frontendAppUrl.replace(/\/+$/, "");
  const resetUrl = `${baseUrl}/auth/reset-password?token=${encodeURIComponent(input.token)}`;
  const expiryLabel = `${input.expiresInMinutes} minute${input.expiresInMinutes === 1 ? "" : "s"}`;

  const subject = "Reset your ShopSphere password";

  const text = [
    "ShopSphere Password Reset",
    "",
    "We received a request to reset your ShopSphere account password.",
    "Use the secure link below to choose a new password:",
    "",
    resetUrl,
    "",
    `This link expires in ${expiryLabel} and can only be used once.`,
    "",
    "If you did not request a password reset, you can safely ignore this email.",
    "Your password will not be changed.",
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${subject}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#F8F7F4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#171717;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#FFFFFF;border:1px solid #E5E7EB;border-radius:12px;overflow:hidden;">
            <tr>
              <td style="padding:28px 32px;background-color:#141518;color:#FFFFFF;">
                <span style="font-size:18px;font-weight:700;letter-spacing:0.06em;">SHOPSPHERE</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;font-weight:600;color:#171717;">
                  Reset your password
                </h1>
                <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#4B5563;">
                  We received a request to reset the password for your ShopSphere account.
                  Click the button below to create a new password.
                </p>
                <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 24px;">
                  <tr>
                    <td style="border-radius:999px;background-color:#2456F5;">
                      <a href="${resetUrl}" style="display:inline-block;padding:13px 28px;font-size:15px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:999px;">
                        Reset Password
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 12px;font-size:13px;line-height:1.6;color:#4B5563;">
                  This link expires in <strong>${expiryLabel}</strong> and can only be used once.
                </p>
                <p style="margin:0 0 16px;font-size:13px;line-height:1.6;color:#6B7280;word-break:break-all;">
                  If the button does not work, copy and paste this link into your browser:<br />
                  <a href="${resetUrl}" style="color:#2456F5;text-decoration:underline;">${resetUrl}</a>
                </p>
                <hr style="border:none;border-top:1px solid #E5E7EB;margin:24px 0;" />
                <p style="margin:0;font-size:13px;line-height:1.5;color:#6B7280;">
                  If you did not request a password reset, you can safely ignore this email.
                  Your account password will remain unchanged.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, html, text, resetUrl };
}

export async function sendPasswordResetEmail(input: {
  to: string;
  token: string;
  expiresAt: Date;
}): Promise<void> {
  const config = requireEmailConfig();
  const client = getResendClient(config.apiKey);

  const expiresInMinutes = Math.max(
    1,
    Math.round((input.expiresAt.getTime() - Date.now()) / 60_000) ||
      env.PASSWORD_RESET_TOKEN_TTL_MINUTES,
  );

  const content = buildPasswordResetEmailContent({
    frontendAppUrl: config.frontendAppUrl,
    token: input.token,
    expiresInMinutes,
  });

  let result: { data: EmailSendResult | null; error: EmailSendError | null };
  try {
    result = await client.emails.send({
      from: config.from,
      to: input.to,
      subject: content.subject,
      html: content.html,
      text: content.text,
    });
  } catch (err: unknown) {
    const label = err instanceof Error ? err.name : "UnknownError";
    console.error(`[ShopSphere Email] Resend send threw ${label}.`);
    throw new Error("Unable to send password reset email.");
  }

  if (result.error) {
    const name = result.error.name ?? "ResendError";
    const status = result.error.statusCode ?? "unknown";
    console.error(
      `[ShopSphere Email] Resend rejected password reset email (${name}, status=${status}).`,
    );
    throw new Error("Unable to send password reset email.");
  }
}
