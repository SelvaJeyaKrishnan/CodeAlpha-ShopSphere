"use client";

import { useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = true,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onCancel();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onCancel, open]);

  if (!open) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-desc"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={onCancel}
        aria-hidden="true"
        className="fixed inset-0 bg-surface-dark/50"
      />
      <div className="relative w-full max-w-md space-y-5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-6 shadow-[0_16px_48px_rgba(20,21,24,0.24)]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={
                destructive
                  ? "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-light-error-container text-light-error"
                  : "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-light-primary-container text-electric-blue"
              }
            >
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2
                id="confirm-dialog-title"
                className="text-title-lg font-semibold text-deep-charcoal"
              >
                {title}
              </h2>
              <p
                id="confirm-dialog-desc"
                className="text-body-sm text-light-on-surface-variant"
              >
                {description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-light-on-surface-variant hover:bg-light-surface-container-low"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-light-outline-variant px-5 py-2 text-label-md font-semibold text-deep-charcoal transition-colors hover:border-deep-charcoal"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={
              destructive
                ? "rounded-full bg-light-error px-5 py-2 text-label-md font-semibold text-light-on-error transition-opacity hover:opacity-90"
                : "rounded-full bg-electric-blue px-5 py-2 text-label-md font-semibold text-light-on-primary transition-opacity hover:opacity-90"
            }
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
