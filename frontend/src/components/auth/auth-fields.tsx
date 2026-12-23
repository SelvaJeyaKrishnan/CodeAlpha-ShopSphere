"use client";

import { useState } from "react";
import { Eye, EyeOff, Info } from "lucide-react";
import type { PasswordStrengthResult } from "@/lib/auth";

export function PrototypeBanner({ message }: { message: string }) {
  return (
    <div
      role="note"
      className="flex items-start gap-2.5 rounded-[8px] border border-light-outline-variant bg-warm-ivory p-3 text-body-sm text-light-on-surface-variant"
    >
      <Info
        className="mt-0.5 h-4 w-4 shrink-0 text-electric-blue"
        aria-hidden="true"
      />
      <p>{message}</p>
    </div>
  );
}

export function AuthInput({
  id,
  label,
  value,
  onChange,
  error,
  type = "text",
  placeholder,
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
}) {
  const errorId = `${id}-error`;
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-label-md font-semibold text-deep-charcoal"
      >
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onChange(event.target.value)}
        className={
          error
            ? "h-11 w-full rounded-[8px] border border-light-error bg-light-surface-container-low px-3.5 text-body-md text-deep-charcoal placeholder:text-light-on-surface-variant focus:border-light-error focus:bg-light-surface-container-lowest focus:outline-none focus:ring-1 focus:ring-light-error"
            : "h-11 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3.5 text-body-md text-deep-charcoal placeholder:text-light-on-surface-variant focus:border-electric-blue focus:bg-light-surface-container-lowest focus:outline-none focus:ring-1 focus:ring-electric-blue"
        }
      />
      {error && (
        <p id={errorId} role="alert" className="text-body-sm text-light-error">
          {error}
        </p>
      )}
    </div>
  );
}

export function PasswordInput({
  id,
  label,
  value,
  onChange,
  error,
  placeholder,
  autoComplete,
  labelAction,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
  autoComplete?: string;
  labelAction?: React.ReactNode;
}) {
  const [visible, setVisible] = useState(false);
  const errorId = `${id}-error`;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="block text-label-md font-semibold text-deep-charcoal"
        >
          {label}
        </label>
        {labelAction}
      </div>

      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => onChange(event.target.value)}
          className={
            error
              ? "h-11 w-full rounded-[8px] border border-light-error bg-light-surface-container-low pl-3.5 pr-11 text-body-md text-deep-charcoal placeholder:text-light-on-surface-variant focus:border-light-error focus:bg-light-surface-container-lowest focus:outline-none focus:ring-1 focus:ring-light-error"
              : "h-11 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low pl-3.5 pr-11 text-body-md text-deep-charcoal placeholder:text-light-on-surface-variant focus:border-electric-blue focus:bg-light-surface-container-lowest focus:outline-none focus:ring-1 focus:ring-electric-blue"
          }
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-pressed={visible}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-[6px] text-light-on-surface-variant transition-colors hover:bg-light-surface-container hover:text-deep-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue"
        >
          {visible ? (
            <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" />
          ) : (
            <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
          )}
        </button>
      </div>

      {error && (
        <p id={errorId} role="alert" className="text-body-sm text-light-error">
          {error}
        </p>
      )}
    </div>
  );
}

const STRENGTH_COLOR: Record<PasswordStrengthResult["score"], string> = {
  0: "bg-light-outline-variant",
  1: "bg-light-error",
  2: "bg-champagne-gold",
  3: "bg-electric-blue",
  4: "bg-light-success",
};

const STRENGTH_TEXT: Record<PasswordStrengthResult["score"], string> = {
  0: "text-light-on-surface-variant",
  1: "text-light-error",
  2: "text-on-champagne-gold",
  3: "text-electric-blue",
  4: "text-light-success",
};

export function PasswordStrengthMeter({
  strength,
}: {
  strength: PasswordStrengthResult;
}) {
  return (
    <div className="space-y-1.5" aria-live="polite">
      <div className="grid grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((segment) => (
          <div
            key={segment}
            className={`h-1 rounded-full transition-colors duration-150 ${
              segment <= strength.score
                ? STRENGTH_COLOR[strength.score]
                : "bg-light-surface-container"
            }`}
          />
        ))}
      </div>
      <div className="flex items-center justify-between gap-2 text-body-sm">
        <span className={`font-medium ${STRENGTH_TEXT[strength.score]}`}>
          {strength.label}
        </span>
        <span className="text-light-on-surface-variant">
          8+ chars, number &amp; symbol
        </span>
      </div>
    </div>
  );
}
