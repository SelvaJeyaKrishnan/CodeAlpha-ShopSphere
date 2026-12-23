import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export function Input({ hasError = false, className, ...props }: InputProps) {
  return (
    <input
      className={cn(
        "h-10 w-full rounded-[8px] border bg-light-surface-container-low px-3 text-body-md text-deep-charcoal placeholder:text-light-on-surface-variant transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue",
        hasError ? "border-light-error focus-visible:ring-light-error" : "border-light-outline-variant",
        className,
      )}
      {...props}
    />
  );
}
