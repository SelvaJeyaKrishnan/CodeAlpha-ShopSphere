"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { KeyRound, Save, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/auth";
import { getInitials } from "@/data/account";
import { getApiErrorMessage } from "@/lib/api-client";
import { PHONE_PATTERN } from "@/lib/auth";
import { adminService } from "@/services/admin.service";
import { useAdmin } from "./admin-provider";

const ROLE_LABELS: Record<string, string> = {
  store_admin: "Store Admin",
  ops_manager: "Operations Manager",
  customer: "Customer",
};

export function AdminProfileClient() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useAdmin();

  if (!user) return null;

  return (
    <AdminProfileForm
      key={`${user.id}-${user.fullName}-${user.phone ?? ""}`}
      initialFullName={user.fullName}
      initialPhone={user.phone ?? ""}
      email={user.email}
      roleLabel={ROLE_LABELS[user.role] ?? user.role}
      onSaved={async () => {
        await refreshUser();
        showToast("Admin profile updated");
      }}
    />
  );
}

function AdminProfileForm({
  initialFullName,
  initialPhone,
  email,
  roleLabel,
  onSaved,
}: {
  initialFullName: string;
  initialPhone: string;
  email: string;
  roleLabel: string;
  onSaved: () => Promise<void>;
}) {
  const [fullName, setFullName] = useState(initialFullName);
  const [phone, setPhone] = useState(initialPhone);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanedName = fullName.trim();
    const cleanedPhone = phone.trim();

    if (cleanedName.length < 2) {
      setError("Full name must be at least 2 characters.");
      return;
    }
    if (cleanedPhone && !PHONE_PATTERN.test(cleanedPhone)) {
      setError("Please enter a valid phone number.");
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await adminService.updateProfile({
        fullName: cleanedName,
        phone: cleanedPhone || null,
      });
      await onSaved();
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Unable to update profile."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <section className="flex flex-col gap-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:flex-row sm:items-center sm:p-6">
        <span className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-electric-blue text-headline-sm font-semibold text-light-on-primary">
          {getInitials(initialFullName)}
        </span>
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-headline-sm font-semibold text-deep-charcoal">
              {initialFullName}
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-light-primary-container px-2.5 py-0.5 text-label-sm font-semibold text-electric-blue">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{roleLabel}</span>
            </span>
          </div>
          <p className="text-body-sm text-light-on-surface-variant">{email}</p>
        </div>
      </section>

      <form
        onSubmit={(e) => void handleSaveProfile(e)}
        noValidate
        className="space-y-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6"
      >
        <h3 className="text-title-lg font-semibold text-deep-charcoal">
          Administrator Details
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="adm-prof-name" className="block text-label-md font-semibold text-deep-charcoal">
              Full Name *
            </label>
            <input
              id="adm-prof-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md text-deep-charcoal"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="adm-prof-phone" className="block text-label-md font-semibold text-deep-charcoal">
              Phone Number
            </label>
            <input
              id="adm-prof-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md text-deep-charcoal"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="adm-prof-email" className="block text-label-md font-semibold text-deep-charcoal">
              Email Address (Read-Only)
            </label>
            <input
              id="adm-prof-email"
              type="email"
              readOnly
              value={email}
              className="h-10 w-full cursor-not-allowed rounded-[8px] border border-light-outline-variant bg-warm-ivory px-3 text-body-md text-light-on-surface-variant"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="adm-prof-role" className="block text-label-md font-semibold text-deep-charcoal">
              Assigned Role (Read-Only)
            </label>
            <input
              id="adm-prof-role"
              type="text"
              readOnly
              value={roleLabel}
              className="h-10 w-full cursor-not-allowed rounded-[8px] border border-light-outline-variant bg-warm-ivory px-3 text-body-md text-light-on-surface-variant"
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="text-body-sm font-medium text-light-error">
            {error}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-electric-blue px-5 py-2 text-label-md font-semibold text-light-on-primary hover:opacity-90 disabled:opacity-60"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>{saving ? "Saving..." : "Save Profile"}</span>
          </button>
        </div>
      </form>

      <section className="flex flex-col gap-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1">
          <h3 className="text-title-lg font-semibold text-deep-charcoal">
            Password &amp; Recovery
          </h3>
          <p className="text-body-sm text-light-on-surface-variant">
            Use the password recovery flow to reset your password via a one-time hashed token.
          </p>
        </div>
        <Link
          href="/auth/forgot-password"
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 self-start rounded-full border border-light-outline-variant px-5 text-label-md font-semibold text-deep-charcoal hover:border-deep-charcoal sm:self-auto"
        >
          <KeyRound className="h-4 w-4" aria-hidden="true" />
          <span>Reset Password</span>
        </Link>
      </section>
    </div>
  );
}
