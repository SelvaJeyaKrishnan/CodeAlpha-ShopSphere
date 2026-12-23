"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Save } from "lucide-react";
import { ErrorState, LoadingState } from "@/components/ui/async-feedback";
import { ApiError, getApiErrorMessage } from "@/lib/api-client";
import {
  adminService,
  type ApiStoreSettings,
} from "@/services/admin.service";
import { useAdmin } from "./admin-provider";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function SettingsClient() {
  const { showToast } = useAdmin();

  const [settings, setSettings] = useState<ApiStoreSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    adminService
      .getSettings(controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setSettings(res.settings);
        setLoadError(null);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (
          controller.signal.aborted ||
          (err instanceof ApiError && err.code === "ABORTED")
        ) {
          return;
        }
        setLoadError(getApiErrorMessage(err, "Unable to load store settings."));
        setLoading(false);
      });

    return () => controller.abort();
  }, [reloadKey]);

  if (loading) return <LoadingState label="Loading store settings..." />;
  if (loadError || !settings) {
    return (
      <ErrorState
        title="Unable to load store settings"
        message={loadError ?? "Please try again."}
        onRetry={() => {
          setLoading(true);
          setLoadError(null);
          setReloadKey((k) => k + 1);
        }}
      />
    );
  }

  return (
    <SettingsForm
      key={settings.updatedAt}
      initial={settings}
      onSaved={(next) => {
        setSettings(next);
        showToast("Store settings saved to database");
      }}
    />
  );
}

function SettingsForm({
  initial,
  onSaved,
}: {
  initial: ApiStoreSettings;
  onSaved: (next: ApiStoreSettings) => void;
}) {
  const [storeName, setStoreName] = useState(initial.storeName);
  const [supportEmail, setSupportEmail] = useState(initial.supportEmail);
  const [currency, setCurrency] = useState(initial.currency);
  const [defaultShipping, setDefaultShipping] = useState(
    (initial.defaultShippingCents / 100).toFixed(2),
  );
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(
    (initial.freeShippingThresholdCents / 100).toFixed(2),
  );
  const [codEnabled, setCodEnabled] = useState(initial.codEnabled);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (storeName.trim().length < 2) {
      setError("Store name must be at least 2 characters.");
      return;
    }
    if (!EMAIL_RE.test(supportEmail.trim())) {
      setError("Enter a valid support email address.");
      return;
    }
    const shipNum = Number(defaultShipping);
    const threshNum = Number(freeShippingThreshold);
    if (!Number.isFinite(shipNum) || shipNum < 0) {
      setError("Default shipping fee must be 0 or greater.");
      return;
    }
    if (!Number.isFinite(threshNum) || threshNum < 0) {
      setError("Free shipping threshold must be 0 or greater.");
      return;
    }

    setError(null);
    setSaving(true);
    try {
      const res = await adminService.updateSettings({
        storeName: storeName.trim(),
        supportEmail: supportEmail.trim(),
        currency: currency.trim().toUpperCase(),
        defaultShippingCents: Math.round(shipNum * 100),
        freeShippingThresholdCents: Math.round(threshNum * 100),
        codEnabled,
      });
      onSaved(res.settings);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Unable to save store settings."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} noValidate className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-headline-md font-semibold text-deep-charcoal">
          Store Settings
        </h2>
        <p className="text-body-sm text-light-on-surface-variant">
          Persisted in Neon PostgreSQL (`StoreSettings`). Security secrets remain server-controlled.
        </p>
      </div>

      <section className="space-y-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6">
        <h3 className="text-title-lg font-semibold text-deep-charcoal">
          General Storefront
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="set-store-name" className="block text-label-md font-semibold text-deep-charcoal">
              Store Name
            </label>
            <input
              id="set-store-name"
              type="text"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md text-deep-charcoal"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-support-email" className="block text-label-md font-semibold text-deep-charcoal">
              Support Email
            </label>
            <input
              id="set-support-email"
              type="email"
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md text-deep-charcoal"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-currency" className="block text-label-md font-semibold text-deep-charcoal">
              Currency (ISO 3-letter)
            </label>
            <select
              id="set-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md text-deep-charcoal"
            >
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
              <option value="INR">INR (₹)</option>
            </select>
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6">
        <h3 className="text-title-lg font-semibold text-deep-charcoal">
          Shipping &amp; Checkout
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="set-ship-fee" className="block text-label-md font-semibold text-deep-charcoal">
              Standard Shipping Fee ($)
            </label>
            <input
              id="set-ship-fee"
              type="number"
              step="0.01"
              min="0"
              value={defaultShipping}
              onChange={(e) => setDefaultShipping(e.target.value)}
              className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-free-thresh" className="block text-label-md font-semibold text-deep-charcoal">
              Free Shipping Threshold ($)
            </label>
            <input
              id="set-free-thresh"
              type="number"
              step="0.01"
              min="0"
              value={freeShippingThreshold}
              onChange={(e) => setFreeShippingThreshold(e.target.value)}
              className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md tabular-nums"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-light-surface-container-low pt-4">
          <div>
            <p className="text-label-lg font-semibold text-deep-charcoal">
              Cash on Delivery (COD)
            </p>
            <p className="text-body-sm text-light-on-surface-variant">
              Enable or disable Cash on Delivery during server-validated checkout.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={codEnabled}
            aria-label="Toggle cash on delivery"
            onClick={() => setCodEnabled((v) => !v)}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
              codEnabled ? "bg-electric-blue" : "bg-light-outline-variant"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                codEnabled ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>
      </section>

      {error && (
        <p role="alert" className="text-body-sm font-medium text-light-error">
          {error}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-electric-blue px-6 py-2.5 text-label-md font-semibold text-light-on-primary hover:opacity-90 disabled:opacity-60"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? "Saving..." : "Save Settings"}</span>
        </button>
      </div>
    </form>
  );
}
