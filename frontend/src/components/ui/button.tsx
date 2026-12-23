import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  pill?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-electric-blue text-light-on-primary hover:opacity-90",
  secondary: "bg-deep-charcoal text-light-on-secondary hover:opacity-90",
  outline:
    "border border-light-outline-variant bg-light-surface-container-lowest text-deep-charcoal hover:bg-light-surface-container-low",
  ghost: "bg-transparent text-deep-charcoal hover:bg-light-surface-container-low",
  danger: "bg-light-error text-light-on-error hover:opacity-90",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-label-md",
  md: "h-10 px-4 text-label-lg",
  lg: "h-12 px-6 text-label-lg",
};

export function Button({
  variant = "primary",
  size = "md",
  pill = false,
  type = "button",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 font-semibold transition-all duration-150 ease-out disabled:pointer-events-none disabled:opacity-50",
        pill ? "rounded-full" : "rounded-[8px]",
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    />
  );
}
