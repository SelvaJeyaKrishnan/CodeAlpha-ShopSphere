"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronDown,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import {
  ALL_HOMEPAGE_PRODUCTS,
  PRIMARY_NAV_ITEMS,
} from "@/data/homepage";
import { useStorefront } from "./storefront-provider";

function SearchResultsPopover({
  query,
  onSelect,
}: {
  query: string;
  onSelect: () => void;
}) {
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return ALL_HOMEPAGE_PRODUCTS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q),
    ).slice(0, 5);
  }, [query]);

  if (!query.trim()) return null;

  return (
    <div
      role="listbox"
      aria-label="Search suggestions"
      className="absolute inset-x-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest shadow-[0_12px_32px_rgba(23,23,23,0.08)]"
    >
      {matches.length === 0 ? (
        <div className="px-4 py-4 text-body-sm text-light-on-surface-variant">
          No homepage items match &ldquo;{query.trim()}&rdquo;.{" "}
          <Link
            href={`/shop?q=${encodeURIComponent(query.trim())}`}
            onClick={onSelect}
            className="font-semibold text-electric-blue hover:underline"
          >
            Search full catalogue
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-light-surface-container-low">
          {matches.map((product) => (
            <li key={product.id}>
              <Link
                href={product.href}
                onClick={onSelect}
                className="flex items-center gap-3 px-3.5 py-2.5 transition-colors duration-150 ease-out hover:bg-warm-ivory"
              >
                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-sm border border-light-outline-variant bg-light-surface-container-lowest p-1">
                  <Image
                    src={product.imageUrl}
                    alt={product.imageAlt}
                    fill
                    sizes="40px"
                    className="object-contain p-0.5"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-label-lg text-deep-charcoal">
                    {product.name}
                  </p>
                  <p className="text-body-sm text-light-on-surface-variant">
                    {product.category}
                  </p>
                </div>
                <span className="shrink-0 text-label-lg text-deep-charcoal tabular-nums">
                  ${product.price.toLocaleString()}
                </span>
              </Link>
            </li>
          ))}
          <li className="bg-warm-ivory px-3.5 py-2 text-right">
            <Link
              href={`/shop?q=${encodeURIComponent(query.trim())}`}
              onClick={onSelect}
              className="text-label-md font-semibold text-electric-blue hover:underline"
            >
              View all results for &ldquo;{query.trim()}&rdquo;
            </Link>
          </li>
        </ul>
      )}
    </div>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { cartCount, wishlistIds } = useStorefront();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(true);
  const [desktopQuery, setDesktopQuery] = useState("");
  const [mobileQuery, setMobileQuery] = useState("");
  const [desktopSearchFocused, setDesktopSearchFocused] = useState(false);
  const [mobileSearchFocused, setMobileSearchFocused] = useState(false);

  const desktopSearchRef = useRef<HTMLDivElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);

  function isNavItemActive(href: string): boolean {
    if (href === "/") return pathname === "/";
    if (href === "/shop") return pathname === "/shop";
    return false;
  }

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        desktopSearchRef.current &&
        !desktopSearchRef.current.contains(event.target as Node)
      ) {
        setDesktopSearchFocused(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
        setDesktopSearchFocused(false);
        setMobileSearchFocused(false);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  function handleDesktopSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = desktopQuery.trim();
    setDesktopSearchFocused(false);
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  }

  function handleMobileSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = mobileQuery.trim();
    setMobileSearchFocused(false);
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  }

  function handleToggleMobileSearch() {
    setMobileSearchOpen((prev) => {
      const next = !prev;
      if (next) {
        window.setTimeout(() => mobileSearchInputRef.current?.focus(), 60);
      } else {
        setMobileSearchFocused(false);
      }
      return next;
    });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-light-outline-variant bg-light-surface-container-lowest">
      {/* Main Row */}
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-2 px-4 md:px-8 lg:h-16 lg:gap-8 lg:px-page-margin">
        {/* Left: Hamburger + Brand + Primary Nav */}
        <div className="flex min-w-0 items-center gap-2.5 lg:gap-8">
          <button
            type="button"
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation-drawer"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-light-outline-variant text-deep-charcoal transition-colors duration-150 ease-out hover:bg-light-surface-container-low lg:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-2 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-sm bg-electric-blue text-light-on-primary lg:h-8 lg:w-8">
              <ShoppingBag
                className="h-4 w-4 lg:h-[18px] lg:w-[18px]"
                aria-hidden="true"
              />
            </span>
            <span className="text-title-md font-semibold tracking-tight text-deep-charcoal lg:text-title-lg">
              SHOPSPHERE
            </span>
          </Link>

          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-6 lg:flex"
          >
            {PRIMARY_NAV_ITEMS.map((item) => {
              const active = isNavItemActive(item.href);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={
                    active
                      ? "relative inline-flex items-center gap-1 border-b-2 border-electric-blue py-5 text-label-lg font-semibold text-electric-blue whitespace-nowrap"
                      : "inline-flex items-center gap-1 py-5 text-label-lg font-semibold text-light-on-surface-variant whitespace-nowrap transition-colors duration-150 ease-out hover:text-deep-charcoal"
                  }
                >
                  <span>{item.label}</span>
                  {item.hasChevron && (
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Center: Desktop Search Bar */}
        <div
          ref={desktopSearchRef}
          className="relative hidden max-w-md flex-1 justify-center md:flex"
        >
          <form
            role="search"
            onSubmit={handleDesktopSearchSubmit}
            className="relative flex w-full items-center"
          >
            <button
              type="submit"
              aria-label="Submit search"
              className="absolute left-3.5 flex items-center justify-center text-light-on-surface-variant hover:text-deep-charcoal"
            >
              <Search className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
            <input
              type="search"
              value={desktopQuery}
              onFocus={() => setDesktopSearchFocused(true)}
              onChange={(event) => {
                setDesktopQuery(event.target.value);
                setDesktopSearchFocused(true);
              }}
              aria-label="Search for products"
              placeholder="Search for products..."
              className="w-full rounded-full border border-light-outline-variant bg-light-surface-container-low py-2 pl-10 pr-4 text-body-md text-deep-charcoal placeholder:text-light-on-surface-variant focus:border-electric-blue focus:bg-light-surface-container-lowest focus:outline-none focus:ring-1 focus:ring-electric-blue"
            />
          </form>

          {desktopSearchFocused && (
            <SearchResultsPopover
              query={desktopQuery}
              onSelect={() => setDesktopSearchFocused(false)}
            />
          )}
        </div>

        {/* Right: Actions */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2 lg:gap-3">
          <button
            type="button"
            aria-label="Toggle search bar"
            aria-expanded={mobileSearchOpen}
            onClick={handleToggleMobileSearch}
            className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-deep-charcoal transition-colors duration-150 ease-out hover:bg-light-surface-container-low md:hidden"
          >
            <Search className="h-5 w-5" aria-hidden="true" />
          </button>

          <Link
            href="/account"
            aria-label="Account"
            className="inline-flex items-center gap-1.5 rounded-[8px] px-2 py-1.5 text-label-lg font-semibold text-deep-charcoal transition-colors duration-150 ease-out hover:bg-light-surface-container-low"
          >
            <User className="h-5 w-5" aria-hidden="true" />
            <span className="hidden sm:inline">Account</span>
            <ChevronDown className="hidden h-4 w-4 sm:inline" aria-hidden="true" />
          </Link>

          <Link
            href="/account#wishlist"
            aria-label={`Wishlist with ${wishlistIds.length} saved items`}
            className="relative hidden h-9 w-9 items-center justify-center rounded-[8px] text-deep-charcoal transition-colors duration-150 ease-out hover:bg-light-surface-container-low sm:inline-flex"
          >
            <Heart className="h-5 w-5" aria-hidden="true" />
            {wishlistIds.length > 0 && (
              <span
                aria-hidden="true"
                className="absolute right-0.5 top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-deep-charcoal px-1 text-[10px] font-semibold leading-none text-light-on-secondary tabular-nums"
              >
                {wishlistIds.length}
              </span>
            )}
          </Link>

          <Link
            href="/cart"
            aria-label={`Shopping bag with ${cartCount} items`}
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-deep-charcoal transition-colors duration-150 ease-out hover:bg-light-surface-container-low"
          >
            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            <span
              role="status"
              aria-hidden="true"
              className="absolute right-0 top-0 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-electric-blue px-1 text-[11px] font-semibold leading-none text-light-on-primary tabular-nums"
            >
              {cartCount}
            </span>
          </Link>
        </div>
      </div>

      {/* Mobile Compact Search Bar */}
      {mobileSearchOpen && (
        <div className="relative px-4 pb-3 md:hidden">
          <form
            role="search"
            onSubmit={handleMobileSearchSubmit}
            className="relative flex w-full items-center"
          >
            <Search
              className="pointer-events-none absolute left-3.5 h-[18px] w-[18px] text-light-on-surface-variant"
              aria-hidden="true"
            />
            <input
              ref={mobileSearchInputRef}
              type="search"
              value={mobileQuery}
              onFocus={() => setMobileSearchFocused(true)}
              onChange={(event) => {
                setMobileQuery(event.target.value);
                setMobileSearchFocused(true);
              }}
              aria-label="Search for products"
              placeholder="Search products, brands..."
              className="w-full rounded-full border border-light-outline-variant bg-light-surface-container-low py-2 pl-10 pr-4 text-body-md text-deep-charcoal placeholder:text-light-on-surface-variant focus:border-electric-blue focus:bg-light-surface-container-lowest focus:outline-none focus:ring-1 focus:ring-electric-blue"
            />
          </form>

          {mobileSearchFocused && (
            <div className="relative">
              <SearchResultsPopover
                query={mobileQuery}
                onSelect={() => setMobileSearchFocused(false)}
              />
            </div>
          )}
        </div>
      )}

      {/* Slide-Down Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.nav
            id="mobile-navigation-drawer"
            aria-label="Mobile Navigation"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
            className="overflow-hidden border-t border-light-outline-variant bg-light-surface-container-lowest lg:hidden"
          >
            <div className="space-y-1 px-4 py-3">
              {PRIMARY_NAV_ITEMS.map((item) => {
                const active = isNavItemActive(item.href);
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={
                      active
                        ? "block rounded-sm bg-light-primary-container px-3 py-2.5 text-label-lg font-semibold text-electric-blue"
                        : "block rounded-sm px-3 py-2.5 text-label-lg font-semibold text-deep-charcoal hover:bg-light-surface-container-low"
                    }
                  >
                    {item.label}
                  </Link>
                );
              })}
              <Link
                href="/account#wishlist"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between rounded-sm px-3 py-2.5 text-label-lg font-semibold text-deep-charcoal hover:bg-light-surface-container-low"
              >
                <span>Wishlist</span>
                <span className="rounded-full bg-light-surface-container-low px-2 py-0.5 text-label-sm tabular-nums text-deep-charcoal">
                  {wishlistIds.length}
                </span>
              </Link>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
