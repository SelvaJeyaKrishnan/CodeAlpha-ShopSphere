"use client";

import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, X } from "lucide-react";
import { useStorefront } from "./storefront-provider";

export function ToastBanner() {
  const { toast, dismissToast } = useStorefront();

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-20 z-50 flex justify-center lg:bottom-6 lg:inset-x-auto lg:right-6"
    >
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
            className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-dark-outline-variant bg-surface-dark px-4 py-2.5 text-label-md text-on-surface-dark shadow-[0_8px_24px_rgba(20,21,24,0.24)]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-champagne-gold" aria-hidden="true" />
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="ml-1 inline-flex h-5 w-5 items-center justify-center rounded-full text-dark-on-surface-variant hover:text-on-surface-dark"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
