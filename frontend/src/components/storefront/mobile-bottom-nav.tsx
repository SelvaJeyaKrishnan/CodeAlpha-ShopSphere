"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Grid2X2, Home, ShoppingBag, Tag, User } from "lucide-react";

const MOBILE_TABS = [
  { label: "Home", href: "/", match: "/", icon: Home },
  { label: "Categories", href: "/#categories", match: "/categories", icon: Grid2X2 },
  { label: "Shop", href: "/shop", match: "/shop", icon: ShoppingBag },
  { label: "Deals", href: "/shop?filter=deals", match: "/deals", icon: Tag },
  { label: "Account", href: "/account", match: "/account", icon: User },
] as const;

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Bottom Navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-light-outline-variant bg-light-surface-container-lowest lg:hidden"
    >
      <div className="grid h-16 grid-cols-5">
        {MOBILE_TABS.map(({ label, href, match, icon: Icon }) => {
          const active = pathname === match;
          return (
            <Link
              key={label}
              href={href}
              aria-current={active ? "page" : undefined}
              className={
                active
                  ? "flex flex-col items-center justify-center gap-0.5 text-electric-blue"
                  : "flex flex-col items-center justify-center gap-0.5 text-light-on-surface-variant transition-colors duration-150 ease-out hover:text-deep-charcoal"
              }
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="text-[11px] font-semibold leading-tight">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
