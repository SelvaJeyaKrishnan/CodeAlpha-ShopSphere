import { z } from "zod";

const strongPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters long.")
  .max(128, "Password must be 128 characters or fewer.")
  .refine((value) => /[A-Za-z]/.test(value), {
    message: "Password must include at least one letter.",
  })
  .refine((value) => /\d/.test(value), {
    message: "Password must include at least one number.",
  })
  .refine((value) => /[^A-Za-z0-9]/.test(value), {
    message: "Password must include at least one symbol.",
  });

const normalizedEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Please provide a valid email address.")
  .max(254, "Email address is too long.");

const phoneSchema = z
  .string()
  .trim()
  .regex(/^[+\d\s().-]{7,20}$/, "Please provide a valid phone number.")
  .optional();

/**
 * Strips any unknown/client-injected properties (including `role`, `isActive`, etc.)
 * so self-registration can never escalate privileges.
 * Accepts either `fullName` or `name` for client ergonomics.
 */
export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2).max(100).optional(),
    name: z.string().trim().min(2).max(100).optional(),
    email: normalizedEmailSchema,
    password: strongPasswordSchema,
    phone: phoneSchema,
    acceptedTerms: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.fullName && !data.name) {
      ctx.addIssue({
        code: "custom",
        path: ["fullName"],
        message: "Full name is required (at least 2 characters).",
      });
    }
  })
  .transform((data) => ({
    fullName: (data.fullName ?? data.name ?? "").trim(),
    email: data.email,
    password: data.password,
    phone: data.phone,
    acceptedTerms: data.acceptedTerms === true,
  }));

export const loginSchema = z.object({
  email: normalizedEmailSchema,
  password: z.string().min(1, "Password is required.").max(128),
});

export const forgotPasswordSchema = z.object({
  email: normalizedEmailSchema,
});

export const resetPasswordSchema = z.object({
  token: z
    .string()
    .trim()
    .min(16, "Invalid or expired password reset token.")
    .max(256, "Invalid or expired password reset token."),
  password: strongPasswordSchema,
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
