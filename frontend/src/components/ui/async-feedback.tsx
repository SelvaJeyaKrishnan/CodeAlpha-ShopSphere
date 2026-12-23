"use client";

import { AlertCircle, Inbox, Loader2, RefreshCw } from "lucide-react";

export function LoadingState({
  label = "Loading...",
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-3 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest px-6 py-12 text-center ${className}`}
    >
      <Loader2
        className="h-6 w-6 animate-spin text-electric-blue"
        aria-hidden="true"
      />
      <p className="text-body-sm font-medium text-light-on-surface-variant">
        {label}
      </p>
    </div>
  );
}

export function ErrorState({
  title = "Unable to load data",
  message = "Please check your connection and try again.",
  onRetry,
  className = "",
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center gap-3 rounded-lg border border-light-error/30 bg-light-error-container/40 px-6 py-10 text-center ${className}`}
    >
      <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-light-error-container text-light-error">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <h3 className="text-title-md font-semibold text-deep-charcoal">
          {title}
        </h3>
        <p className="max-w-md text-body-sm text-light-on-surface-variant">
          {message}
        </p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-electric-blue px-5 py-2 text-label-md font-semibold text-light-on-primary transition-opacity hover:opacity-90"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Try Again</span>
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title = "Nothing here yet",
  description = "There are no records to display right now.",
  action,
  className = "",
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-light-outline-variant bg-warm-ivory px-6 py-12 text-center ${className}`}
    >
      <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-light-surface-container-low text-light-on-surface-variant">
        <Inbox className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <h3 className="text-title-md font-semibold text-deep-charcoal">
          {title}
        </h3>
        <p className="max-w-md text-body-sm text-light-on-surface-variant">
          {description}
        </p>
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}
