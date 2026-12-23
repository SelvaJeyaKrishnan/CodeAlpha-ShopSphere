import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, ShoppingBag } from "lucide-react";

interface AuthShellProps {
  backHref: string;
  backLabel: string;
  children: ReactNode;
}

export function AuthShell({ backHref, backLabel, children }: AuthShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-warm-ivory text-deep-charcoal">
      {/* Minimal Stitch Auth Header */}
      <header className="border-b border-light-outline-variant bg-light-surface-container-lowest">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 md:px-8 lg:px-page-margin">
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-2 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-sm bg-electric-blue text-light-on-primary">
              <ShoppingBag className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <span className="text-title-lg font-semibold tracking-tight text-deep-charcoal">
              SHOPSPHERE
            </span>
          </Link>

          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-label-md font-medium text-light-on-surface-variant transition-colors hover:text-deep-charcoal sm:text-label-lg"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>
        </div>
      </header>

      {/* Centered Card Area */}
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-10 sm:py-14">
        <div className="w-full max-w-[440px] rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-6 sm:p-8">
          {children}
        </div>

        <p className="mt-6 max-w-[440px] text-center text-body-sm text-light-on-surface-variant">
          Secure HTTP-only cookie authentication · ShopSphere API
        </p>
      </main>
    </div>
  );
}
