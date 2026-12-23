import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type BadgeVariant = "neutral" | "primary" | "success" | "error" | "gold";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variantClasses: Record<BadgeVariant, string> = {
  neutral: "bg-light-surface-container-low text-deep-charcoal",
  primary: "bg-light-primary-container text-light-on-primary-container",
  success: "bg-light-success-container text-light-on-success-container",
  error: "bg-light-error-container text-light-on-error-container",
  gold: "bg-champagne-gold text-on-champagne-gold",
};

export function Badge({ variant = "neutral", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-label-sm tabular-nums",
        variantClasses[variant],
        className,
      )}
      {...props}
    />
  );
}
