import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { FOOTER_COLUMNS } from "@/data/homepage";
import { NewsletterForm } from "./newsletter-form";

const SOCIAL_LINKS = [
  {
    label: "ShopSphere on YouTube",
    href: "#youtube",
    viewBox: "0 0 24 24",
    path: "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z",
    sizeClass: "h-4 w-4",
  },
  {
    label: "ShopSphere on Instagram",
    href: "#instagram",
    viewBox: "0 0 24 24",
    path: "M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z",
    sizeClass: "h-4 w-4",
  },
  {
    label: "ShopSphere on X",
    href: "#x",
    viewBox: "0 0 24 24",
    path: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z",
    sizeClass: "h-3.5 w-3.5",
  },
  {
    label: "ShopSphere on Facebook",
    href: "#facebook",
    viewBox: "0 0 24 24",
    path: "M22.675 0h-21.35c-.732 0-1.325.593-1.325 1.325v21.351c0 .731.593 1.324 1.325 1.324h11.495v-9.294h-3.128v-3.622h3.128v-2.671c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12v9.293h6.116c.73 0 1.323-.593 1.323-1.325v-21.35c0-.732-.593-1.325-1.325-1.325z",
    sizeClass: "h-4 w-4",
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="mt-12 border-t border-dark-outline-variant bg-surface-dark pb-16 text-on-surface-dark lg:pb-0">
      <div className="mx-auto max-w-[1440px] px-4 py-12 md:px-8 lg:px-page-margin lg:py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Description & Social */}
          <div className="space-y-4 lg:col-span-3">
            <Link href="#top" className="inline-flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-sm bg-electric-blue text-light-on-primary">
                <ShoppingBag className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <span className="text-title-lg font-semibold tracking-tight text-on-surface-dark">
                SHOPSPHERE
              </span>
            </Link>
            <p className="max-w-xs text-body-sm text-dark-on-surface-variant text-pretty">
              Shop Smart. Live Better. An international shopping destination for curated
              electronics, modern fashion, and refined everyday essentials.
            </p>
            <div className="flex items-center gap-3 pt-1">
              {SOCIAL_LINKS.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  aria-label={social.label}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-dark-outline-variant text-dark-on-surface-variant transition-colors duration-150 ease-out hover:border-on-surface-dark hover:text-on-surface-dark"
                >
                  <svg
                    className={`${social.sizeClass} fill-current`}
                    viewBox={social.viewBox}
                    aria-hidden="true"
                  >
                    <path d={social.path} />
                  </svg>
                </a>
              ))}
            </div>
          </div>

          {/* Link Columns */}
          {FOOTER_COLUMNS.map((column) => (
            <div key={column.heading} className="space-y-3 lg:col-span-2">
              <h3 className="text-label-lg font-semibold text-on-surface-dark">
                {column.heading}
              </h3>
              <ul className="space-y-2">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-body-sm text-dark-on-surface-variant transition-colors duration-150 ease-out hover:text-on-surface-dark"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Newsletter */}
          <div className="space-y-3 lg:col-span-3">
            <h3 className="text-label-lg font-semibold text-on-surface-dark">
              Subscribe to our newsletter
            </h3>
            <p className="text-body-sm text-dark-on-surface-variant">
              Get the latest seasonal deals and new arrival updates.
            </p>
            <NewsletterForm />
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-dark-outline-variant pt-6 sm:flex-row">
          <p className="text-body-sm text-dark-on-surface-variant">
            © 2026 ShopSphere. All rights reserved.
          </p>
          <div className="flex items-center gap-4 text-body-sm text-dark-on-surface-variant">
            <Link
              href="/legal/terms"
              className="transition-colors duration-150 ease-out hover:text-on-surface-dark"
            >
              Terms of Service
            </Link>
            <span aria-hidden="true">·</span>
            <Link
              href="/legal/privacy"
              className="transition-colors duration-150 ease-out hover:text-on-surface-dark"
            >
              Privacy Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
