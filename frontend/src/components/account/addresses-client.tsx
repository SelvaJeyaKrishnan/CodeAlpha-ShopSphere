"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { MapPin, Plus } from "lucide-react";
import { ErrorState, LoadingState } from "@/components/ui/async-feedback";
import { ApiError, getApiErrorMessage } from "@/lib/api-client";
import { PHONE_PATTERN } from "@/lib/auth";
import { COUNTRIES } from "@/lib/checkout";
import { countryCodeToName, countryNameToCode } from "@/lib/order-ui";
import { addressService } from "@/services/address.service";
import type { ApiAddress } from "@/types/api";

interface AddressDraft {
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  countryCode: string;
  isDefault: boolean;
}

type AddressErrors = Partial<Record<keyof AddressDraft, string>>;

const EMPTY_DRAFT: AddressDraft = {
  label: "Home",
  recipientName: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postalCode: "",
  countryCode: "US",
  isDefault: false,
};

export function AddressesClient() {
  const [addresses, setAddresses] = useState<ApiAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<AddressDraft>(EMPTY_DRAFT);
  const [errors, setErrors] = useState<AddressErrors>({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    addressService
      .listAddresses(controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setAddresses(res.items);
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
        setLoadError(getApiErrorMessage(err, "Unable to load saved addresses."));
        setLoading(false);
      });

    return () => controller.abort();
  }, [reloadKey]);

  function handleRetry() {
    setLoading(true);
    setLoadError(null);
    setReloadKey((k) => k + 1);
  }

  function openAddForm() {
    setEditingId(null);
    setDraft(EMPTY_DRAFT);
    setErrors({});
    setActionError(null);
    setFormOpen(true);
  }

  function openEditForm(address: ApiAddress) {
    setEditingId(address.id);
    setDraft({
      label: address.label ?? "Home",
      recipientName: address.recipientName,
      phone: address.phone ?? "",
      line1: address.line1,
      line2: address.line2 ?? "",
      city: address.city,
      state: address.state ?? "",
      postalCode: address.postalCode,
      countryCode: address.countryCode,
      isDefault: address.isDefault,
    });
    setErrors({});
    setActionError(null);
    setFormOpen(true);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError(null);
    const nextErrors: AddressErrors = {};

    if (!draft.label.trim()) nextErrors.label = "Please add a label (e.g., Home).";
    if (draft.recipientName.trim().length < 2) {
      nextErrors.recipientName = "Please enter the recipient's full name.";
    }
    if (draft.phone.trim() && !PHONE_PATTERN.test(draft.phone.trim())) {
      nextErrors.phone = "Please enter a valid phone number.";
    }
    if (draft.line1.trim().length < 3) {
      nextErrors.line1 = "Please enter the street address.";
    }
    if (draft.city.trim().length < 2) nextErrors.city = "Please enter the city.";
    if (draft.postalCode.trim().length < 2) {
      nextErrors.postalCode = "Please enter a valid postal code.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        label: draft.label.trim() || null,
        recipientName: draft.recipientName.trim(),
        phone: draft.phone.trim() || null,
        line1: draft.line1.trim(),
        line2: draft.line2.trim() || null,
        city: draft.city.trim(),
        state: draft.state.trim() || null,
        postalCode: draft.postalCode.trim(),
        countryCode: countryNameToCode(draft.countryCode),
      };

      if (editingId) {
        await addressService.updateAddress(editingId, payload);
        if (draft.isDefault) {
          await addressService.setDefaultAddress(editingId);
        }
      } else {
        await addressService.createAddress({
          ...payload,
          isDefault: draft.isDefault,
        });
      }

      const refreshed = await addressService.listAddresses();
      setAddresses(refreshed.items);
      setFormOpen(false);
      setEditingId(null);
      setDraft(EMPTY_DRAFT);
      setErrors({});
    } catch (err: unknown) {
      setActionError(getApiErrorMessage(err, "Unable to save address."));
    } finally {
      setSaving(false);
    }
  }

  async function handleSetDefault(id: string) {
    setBusyId(id);
    setActionError(null);
    try {
      await addressService.setDefaultAddress(id);
      const refreshed = await addressService.listAddresses();
      setAddresses(refreshed.items);
    } catch (err: unknown) {
      setActionError(getApiErrorMessage(err, "Unable to update default address."));
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    setActionError(null);
    try {
      await addressService.deleteAddress(id);
      const refreshed = await addressService.listAddresses();
      setAddresses(refreshed.items);
    } catch (err: unknown) {
      setActionError(
        getApiErrorMessage(
          err,
          "Unable to delete address. Addresses referenced by existing orders cannot be removed.",
        ),
      );
    } finally {
      setBusyId(null);
    }
  }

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
        <span className="font-medium text-deep-charcoal">Saved Addresses</span>
      </nav>

      {/* Address Book Grid */}
      <section className="space-y-5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 lg:p-8">
        <div className="flex flex-col gap-3 border-b border-light-outline-variant pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-headline-md font-semibold text-deep-charcoal lg:text-headline-lg">
              Saved Addresses
            </h1>
            <p className="mt-1 text-body-md text-light-on-surface-variant">
              Manage shipping addresses saved in your ShopSphere account.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-full bg-electric-blue px-5 py-2.5 text-label-md font-semibold text-light-on-primary transition-opacity hover:opacity-90 sm:self-auto"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add New Address</span>
          </button>
        </div>

        {actionError && (
          <div
            role="alert"
            className="rounded-[8px] border border-light-error/30 bg-light-error-container/40 px-4 py-3 text-body-sm text-deep-charcoal"
          >
            {actionError}
          </div>
        )}

        {loading ? (
          <LoadingState label="Loading saved addresses..." />
        ) : loadError ? (
          <ErrorState
            title="Unable to load saved addresses"
            message={loadError}
            onRetry={handleRetry}
          />
        ) : addresses.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[8px] border border-dashed border-light-outline-variant bg-warm-ivory px-6 py-14 text-center">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-light-surface-container-low text-light-on-surface-variant">
              <MapPin className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-title-lg font-semibold text-deep-charcoal">
              No saved addresses
            </h2>
            <p className="mt-1 max-w-sm text-body-sm text-light-on-surface-variant">
              Add a shipping address to use during checkout.
            </p>
            <button
              type="button"
              onClick={openAddForm}
              className="mt-5 rounded-full bg-electric-blue px-5 py-2 text-label-md font-semibold text-light-on-primary hover:opacity-90"
            >
              Add First Address
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {addresses.map((address) => {
              const isBusy = busyId === address.id;
              return (
                <article
                  key={address.id}
                  className={
                    address.isDefault
                      ? "flex flex-col justify-between gap-4 rounded-[8px] border-2 border-electric-blue bg-light-surface-container-lowest p-5"
                      : "flex flex-col justify-between gap-4 rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-5"
                  }
                >
                  <div className="space-y-1.5 text-body-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-title-md font-semibold text-deep-charcoal">
                          {address.recipientName}
                        </h2>
                        {address.label && (
                          <span className="rounded-full bg-light-surface-container-low px-2 py-0.5 text-label-sm text-light-on-surface-variant">
                            {address.label}
                          </span>
                        )}
                        {address.isDefault && (
                          <span className="rounded-full bg-light-primary-container px-2 py-0.5 text-label-sm text-electric-blue">
                            Default
                          </span>
                        )}
                      </div>

                      {!address.isDefault && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleSetDefault(address.id)}
                          className="shrink-0 text-label-sm font-semibold text-electric-blue hover:underline disabled:opacity-50"
                        >
                          Set as Default
                        </button>
                      )}
                    </div>

                    <p className="text-light-on-surface-variant">
                      {address.line1}
                      {address.line2 ? `, ${address.line2}` : ""}, {address.city}
                      {address.state ? `, ${address.state}` : ""}{" "}
                      {address.postalCode}, {countryCodeToName(address.countryCode)}
                    </p>
                    {address.phone && (
                      <p className="text-light-on-surface-variant">{address.phone}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-4 border-t border-light-surface-container-low pt-3 text-label-md">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openEditForm(address)}
                      className="font-semibold text-electric-blue hover:underline disabled:opacity-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDelete(address.id)}
                      aria-label={`Delete ${address.label ?? address.recipientName} address`}
                      className="font-semibold text-light-error hover:underline disabled:opacity-50"
                    >
                      {isBusy ? "Working..." : "Delete"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Add / Edit Address Form */}
      {formOpen && (
        <section className="space-y-5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 lg:p-8">
          <h2 className="text-title-lg font-semibold text-deep-charcoal">
            {editingId ? "Edit Address" : "Add New Address"}
          </h2>

          <form onSubmit={(e) => void handleSave(e)} noValidate className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="addr-label"
                  className="block text-label-md font-semibold text-deep-charcoal"
                >
                  Address Label *
                </label>
                <input
                  id="addr-label"
                  type="text"
                  value={draft.label}
                  onChange={(e) => {
                    setDraft((p) => ({ ...p, label: e.target.value }));
                    if (errors.label) setErrors((p) => ({ ...p, label: undefined }));
                  }}
                  placeholder="Home, Office, Studio"
                  className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md text-deep-charcoal focus:border-electric-blue focus:bg-light-surface-container-lowest focus:outline-none focus:ring-1 focus:ring-electric-blue"
                />
                {errors.label && (
                  <p role="alert" className="text-body-sm text-light-error">
                    {errors.label}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="addr-fullName"
                  className="block text-label-md font-semibold text-deep-charcoal"
                >
                  Recipient Name *
                </label>
                <input
                  id="addr-fullName"
                  type="text"
                  value={draft.recipientName}
                  onChange={(e) => {
                    setDraft((p) => ({ ...p, recipientName: e.target.value }));
                    if (errors.recipientName) {
                      setErrors((p) => ({ ...p, recipientName: undefined }));
                    }
                  }}
                  placeholder="Elena Martinez"
                  className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md text-deep-charcoal focus:border-electric-blue focus:bg-light-surface-container-lowest focus:outline-none focus:ring-1 focus:ring-electric-blue"
                />
                {errors.recipientName && (
                  <p role="alert" className="text-body-sm text-light-error">
                    {errors.recipientName}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="addr-phone"
                  className="block text-label-md font-semibold text-deep-charcoal"
                >
                  Mobile Number
                </label>
                <input
                  id="addr-phone"
                  type="tel"
                  value={draft.phone}
                  onChange={(e) => {
                    setDraft((p) => ({ ...p, phone: e.target.value }));
                    if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
                  }}
                  placeholder="+1 (415) 555-0192"
                  className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md text-deep-charcoal focus:border-electric-blue focus:bg-light-surface-container-lowest focus:outline-none focus:ring-1 focus:ring-electric-blue"
                />
                {errors.phone && (
                  <p role="alert" className="text-body-sm text-light-error">
                    {errors.phone}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="addr-country"
                  className="block text-label-md font-semibold text-deep-charcoal"
                >
                  Country *
                </label>
                <select
                  id="addr-country"
                  value={countryCodeToName(draft.countryCode)}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      countryCode: countryNameToCode(e.target.value),
                    }))
                  }
                  className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md text-deep-charcoal focus:border-electric-blue focus:bg-light-surface-container-lowest focus:outline-none focus:ring-1 focus:ring-electric-blue"
                >
                  {COUNTRIES.map((country) => (
                    <option key={country} value={country}>
                      {country}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label
                  htmlFor="addr-line1"
                  className="block text-label-md font-semibold text-deep-charcoal"
                >
                  Street Address *
                </label>
                <input
                  id="addr-line1"
                  type="text"
                  value={draft.line1}
                  onChange={(e) => {
                    setDraft((p) => ({ ...p, line1: e.target.value }));
                    if (errors.line1) setErrors((p) => ({ ...p, line1: undefined }));
                  }}
                  placeholder="742 Mercer Street"
                  className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md text-deep-charcoal focus:border-electric-blue focus:bg-light-surface-container-lowest focus:outline-none focus:ring-1 focus:ring-electric-blue"
                />
                {errors.line1 && (
                  <p role="alert" className="text-body-sm text-light-error">
                    {errors.line1}
                  </p>
                )}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label
                  htmlFor="addr-line2"
                  className="block text-label-md font-semibold text-deep-charcoal"
                >
                  Apartment / Suite (Optional)
                </label>
                <input
                  id="addr-line2"
                  type="text"
                  value={draft.line2}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, line2: e.target.value }))
                  }
                  placeholder="Suite 4B"
                  className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md text-deep-charcoal focus:border-electric-blue focus:bg-light-surface-container-lowest focus:outline-none focus:ring-1 focus:ring-electric-blue"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="addr-city"
                  className="block text-label-md font-semibold text-deep-charcoal"
                >
                  City *
                </label>
                <input
                  id="addr-city"
                  type="text"
                  value={draft.city}
                  onChange={(e) => {
                    setDraft((p) => ({ ...p, city: e.target.value }));
                    if (errors.city) setErrors((p) => ({ ...p, city: undefined }));
                  }}
                  placeholder="San Francisco"
                  className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md text-deep-charcoal focus:border-electric-blue focus:bg-light-surface-container-lowest focus:outline-none focus:ring-1 focus:ring-electric-blue"
                />
                {errors.city && (
                  <p role="alert" className="text-body-sm text-light-error">
                    {errors.city}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="addr-state"
                    className="block text-label-md font-semibold text-deep-charcoal"
                  >
                    State
                  </label>
                  <input
                    id="addr-state"
                    type="text"
                    value={draft.state}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, state: e.target.value }))
                    }
                    placeholder="CA"
                    className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md text-deep-charcoal focus:border-electric-blue focus:bg-light-surface-container-lowest focus:outline-none focus:ring-1 focus:ring-electric-blue"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="addr-postal"
                    className="block text-label-md font-semibold text-deep-charcoal"
                  >
                    Postal Code *
                  </label>
                  <input
                    id="addr-postal"
                    type="text"
                    value={draft.postalCode}
                    onChange={(e) => {
                      setDraft((p) => ({ ...p, postalCode: e.target.value }));
                      if (errors.postalCode) {
                        setErrors((p) => ({ ...p, postalCode: undefined }));
                      }
                    }}
                    placeholder="94107"
                    className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md text-deep-charcoal focus:border-electric-blue focus:bg-light-surface-container-lowest focus:outline-none focus:ring-1 focus:ring-electric-blue"
                  />
                  {errors.postalCode && (
                    <p role="alert" className="text-body-sm text-light-error">
                      {errors.postalCode}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 text-body-sm text-deep-charcoal">
              <input
                type="checkbox"
                checked={draft.isDefault}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, isDefault: e.target.checked }))
                }
                className="h-4 w-4 rounded-[4px] border-light-outline accent-electric-blue"
              />
              <span>Set as default shipping address</span>
            </label>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-10 items-center justify-center rounded-full bg-electric-blue px-6 text-label-lg font-semibold text-light-on-primary hover:opacity-90 disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Address"
                    : "Save Address"}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setFormOpen(false);
                  setEditingId(null);
                  setErrors({});
                  setActionError(null);
                }}
                className="inline-flex h-10 items-center justify-center rounded-full border border-light-outline-variant px-5 text-label-lg font-semibold text-deep-charcoal hover:border-deep-charcoal"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
