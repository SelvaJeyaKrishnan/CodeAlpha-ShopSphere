"use client";

import Link from "next/link";
import { Info, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/auth";
import { getInitials } from "@/data/account";

const ROLE_LABELS: Record<string, string> = {
  customer: "Customer",
  store_admin: "Store Admin",
  ops_manager: "Operations Manager",
};

export function ProfileClient() {
  const { user } = useAuth();

  if (!user) return null;

  const initials = getInitials(user.fullName);
  const roleLabel = ROLE_LABELS[user.role] ?? user.role;
  const joinedLabel = new Date(user.createdAt).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="space-y-6">
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-body-sm text-light-on-surface-variant"
      >
        <Link href="/" className="hover:text-deep-charcoal">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/account" className="hover:text-deep-charcoal">
          Account
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-deep-charcoal">Profile Management</span>
      </nav>

      <section className="space-y-6 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 lg:p-8">
        <div className="border-b border-light-outline-variant pb-4">
          <h1 className="text-headline-md font-semibold text-deep-charcoal lg:text-headline-lg">
            Profile Information
          </h1>
          <p className="mt-1 text-body-md text-light-on-surface-variant">
            Loaded directly from your authenticated ShopSphere account.
          </p>
        </div>

        {/* Avatar Initials Summary */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-light-primary-container text-headline-md font-semibold text-electric-blue">
            {initials}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-title-md font-semibold text-deep-charcoal">
                {user.fullName}
              </p>
              <span className="inline-flex items-center gap-1 rounded-full bg-light-primary-container px-2.5 py-0.5 text-label-sm font-semibold text-electric-blue">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{roleLabel}</span>
              </span>
            </div>
            <p className="text-body-sm text-light-on-surface-variant">
              Member since {joinedLabel}
            </p>
          </div>
        </div>

        <div
          role="note"
          className="flex items-start gap-2.5 rounded-[8px] border border-light-outline-variant bg-warm-ivory p-3.5 text-body-sm text-light-on-surface-variant"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-electric-blue" aria-hidden="true" />
          <p>
            <span className="font-semibold text-deep-charcoal">Read-only view:</span>{" "}
            A backend profile-update endpoint is not implemented yet, so these fields
            reflect your live database record and cannot be edited here without fake
            persistence.
          </p>
        </div>

        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1 rounded-[8px] border border-light-outline-variant bg-warm-ivory/60 p-4">
            <dt className="text-label-sm font-semibold uppercase tracking-wider text-light-on-surface-variant">
              Full Name
            </dt>
            <dd className="text-body-md font-medium text-deep-charcoal">
              {user.fullName}
            </dd>
          </div>

          <div className="space-y-1 rounded-[8px] border border-light-outline-variant bg-warm-ivory/60 p-4">
            <dt className="text-label-sm font-semibold uppercase tracking-wider text-light-on-surface-variant">
              Email Address
            </dt>
            <dd className="text-body-md font-medium text-deep-charcoal break-all">
              {user.email}
            </dd>
          </div>

          <div className="space-y-1 rounded-[8px] border border-light-outline-variant bg-warm-ivory/60 p-4">
            <dt className="text-label-sm font-semibold uppercase tracking-wider text-light-on-surface-variant">
              Phone Number
            </dt>
            <dd className="text-body-md font-medium text-deep-charcoal tabular-nums">
              {user.phone ?? "Not provided"}
            </dd>
          </div>

          <div className="space-y-1 rounded-[8px] border border-light-outline-variant bg-warm-ivory/60 p-4">
            <dt className="text-label-sm font-semibold uppercase tracking-wider text-light-on-surface-variant">
              Account Role
            </dt>
            <dd className="text-body-md font-medium text-deep-charcoal">
              {roleLabel}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
