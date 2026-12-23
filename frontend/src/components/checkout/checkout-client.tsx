"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  CreditCard,
  Info,
  Lock,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Zap,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { useStorefront } from "@/components/storefront";
import { ErrorState, LoadingState } from "@/components/ui/async-feedback";
import { ApiError, getApiErrorMessage } from "@/lib/api-client";
import { PHONE_PATTERN } from "@/lib/auth";
import { COUNTRIES } from "@/lib/checkout";
import {
  FALLBACK_ORDER_IMAGE,
  countryCodeToName,
  countryNameToCode,
  formatCents,
  generateIdempotencyKey,
} from "@/lib/order-ui";
import { addressService } from "@/services/address.service";
import { orderService } from "@/services/order.service";
import type {
  ApiAddress,
  ApiCheckoutSummary,
  ApiDeliveryMethod,
  ApiDemoPaymentMethod,
} from "@/types/api";

type CheckoutStep = 1 | 2 | 3 | 4;

const STEP_META: Array<{ id: CheckoutStep; label: string }> = [
  { id: 1, label: "Shipping Address" },
  { id: 2, label: "Delivery Method" },
  { id: 3, label: "Payment Method" },
  { id: 4, label: "Review Order" },
];

const IDEMPOTENCY_STORAGE_KEY = "shopsphere_checkout_idempotency";

interface NewAddressForm {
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

const EMPTY_ADDRESS_FORM: NewAddressForm = {
  label: "Home",
  recipientName: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postalCode: "",
  countryCode: "US",
  isDefault: true,
};

function readOrCreateIdempotencyKey(signature: string): string {
  try {
    const raw = window.sessionStorage.getItem(IDEMPOTENCY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { signature?: string; key?: string };
      if (parsed.signature === signature && typeof parsed.key === "string" && parsed.key.length >= 8) {
        return parsed.key;
      }
    }
  } catch {
    // Ignore storage read errors.
  }
  const key = generateIdempotencyKey();
  try {
    window.sessionStorage.setItem(
      IDEMPOTENCY_STORAGE_KEY,
      JSON.stringify({ signature, key }),
    );
  } catch {
    // Ignore storage write errors.
  }
  return key;
}

function clearStoredIdempotencyKey(): void {
  try {
    window.sessionStorage.removeItem(IDEMPOTENCY_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export function CheckoutClient() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const {
    cartItems,
    cartCount,
    cartSubtotal,
    hasAvailabilityIssues,
    cartLoading,
    cartError,
    retryCart,
  } = useStorefront();

  const [step, setStep] = useState<CheckoutStep>(1);
  const [maxReachedStep, setMaxReachedStep] = useState<CheckoutStep>(1);

  const [addresses, setAddresses] = useState<ApiAddress[]>([]);
  const [addressesLoading, setAddressesLoading] = useState(true);
  const [addressesError, setAddressesError] = useState<string | null>(null);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const [newAddress, setNewAddress] = useState<NewAddressForm>(EMPTY_ADDRESS_FORM);
  const [addressFormErrors, setAddressFormErrors] = useState<
    Partial<Record<keyof NewAddressForm, string>>
  >({});
  const [savingAddress, setSavingAddress] = useState(false);
  const [addressActionError, setAddressActionError] = useState<string | null>(null);

  const [deliveryMethod, setDeliveryMethod] = useState<ApiDeliveryMethod>("standard");
  const [paymentMethod, setPaymentMethod] =
    useState<ApiDemoPaymentMethod>("simulated_card");

  const [checkoutSummary, setCheckoutSummary] =
    useState<ApiCheckoutSummary | null>(null);
  const [validatingCheckout, setValidatingCheckout] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const orderSubmittedRef = useRef(false);

  const cartSignature = useMemo(
    () =>
      cartItems
        .map((item) => `${item.key}:${item.quantity}:${item.unitPrice}`)
        .sort()
        .join("|"),
    [cartItems],
  );

  // Load authenticated user's saved addresses.
  useEffect(() => {
    if (!isAuthenticated) return;
    const controller = new AbortController();
    addressService
      .listAddresses(controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setAddresses(res.items);
        const defaultAddr =
          res.items.find((a) => a.isDefault) ?? res.items[0] ?? null;
        if (defaultAddr) {
          setSelectedAddressId(defaultAddr.id);
          setShowNewAddressForm(false);
        } else {
          setShowNewAddressForm(true);
        }
        setAddressesError(null);
        setAddressesLoading(false);
      })
      .catch((err: unknown) => {
        if (
          controller.signal.aborted ||
          (err instanceof ApiError && err.code === "ABORTED")
        ) {
          return;
        }
        setAddressesError(
          getApiErrorMessage(err, "Unable to load your saved addresses."),
        );
        setAddressesLoading(false);
      });

    return () => controller.abort();
  }, [isAuthenticated]);

  function advanceToStep(nextStep: CheckoutStep) {
    setStep(nextStep);
    setMaxReachedStep((prev) => (nextStep > prev ? nextStep : prev));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function runServerValidation(
    addressId: string,
    method: ApiDeliveryMethod,
  ): Promise<ApiCheckoutSummary | null> {
    setValidatingCheckout(true);
    setValidationError(null);
    try {
      const res = await orderService.validateCheckout({
        shippingAddressId: addressId,
        deliveryMethod: method,
      });
      setCheckoutSummary(res.checkout);
      if (!res.checkout.codEnabled && paymentMethod === "cod") {
        setPaymentMethod("simulated_card");
      }
      return res.checkout;
    } catch (err: unknown) {
      setCheckoutSummary(null);
      setValidationError(
        getApiErrorMessage(
          err,
          "Unable to validate checkout with the server. Please check your cart and address.",
        ),
      );
      return null;
    } finally {
      setValidatingCheckout(false);
    }
  }

  async function handleCreateAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAddressActionError(null);
    const errors: Partial<Record<keyof NewAddressForm, string>> = {};
    if (newAddress.recipientName.trim().length < 2) {
      errors.recipientName = "Please enter the recipient's full name.";
    }
    if (newAddress.phone.trim() && !PHONE_PATTERN.test(newAddress.phone.trim())) {
      errors.phone = "Please enter a valid phone number.";
    }
    if (newAddress.line1.trim().length < 3) {
      errors.line1 = "Please enter the street address.";
    }
    if (newAddress.city.trim().length < 2) {
      errors.city = "Please enter the city.";
    }
    if (newAddress.postalCode.trim().length < 2) {
      errors.postalCode = "Please enter a valid postal code.";
    }

    if (Object.keys(errors).length > 0) {
      setAddressFormErrors(errors);
      return;
    }

    setSavingAddress(true);
    try {
      const res = await addressService.createAddress({
        label: newAddress.label.trim() || null,
        recipientName: newAddress.recipientName.trim(),
        phone: newAddress.phone.trim() || null,
        line1: newAddress.line1.trim(),
        line2: newAddress.line2.trim() || null,
        city: newAddress.city.trim(),
        state: newAddress.state.trim() || null,
        postalCode: newAddress.postalCode.trim(),
        countryCode: countryNameToCode(newAddress.countryCode),
        isDefault: newAddress.isDefault,
      });
      setAddresses((prev) => [
        res.address,
        ...prev.map((a) => (res.address.isDefault ? { ...a, isDefault: false } : a)),
      ]);
      setSelectedAddressId(res.address.id);
      setShowNewAddressForm(false);
      setNewAddress(EMPTY_ADDRESS_FORM);
      setAddressFormErrors({});
    } catch (err: unknown) {
      setAddressActionError(
        getApiErrorMessage(err, "Unable to save shipping address."),
      );
    } finally {
      setSavingAddress(false);
    }
  }

  async function handleContinueFromShipping() {
    if (!selectedAddressId) {
      setAddressActionError("Please select or save a shipping address first.");
      return;
    }
    setAddressActionError(null);
    const summary = await runServerValidation(selectedAddressId, deliveryMethod);
    if (summary) {
      advanceToStep(2);
    }
  }

  async function handleDeliverySelect(method: ApiDeliveryMethod) {
    setDeliveryMethod(method);
    if (selectedAddressId) {
      await runServerValidation(selectedAddressId, method);
    }
  }

  async function handleContinueFromDelivery() {
    if (!selectedAddressId) {
      setStep(1);
      return;
    }
    const summary = await runServerValidation(selectedAddressId, deliveryMethod);
    if (summary) {
      advanceToStep(3);
    }
  }

  async function handlePlaceOrder() {
    if (
      orderSubmittedRef.current ||
      isPlacingOrder ||
      !selectedAddressId ||
      cartItems.length === 0
    ) {
      return;
    }

    orderSubmittedRef.current = true;
    setIsPlacingOrder(true);
    setOrderError(null);

    const idempotencySignature = `${cartSignature}::${selectedAddressId}::${deliveryMethod}::${paymentMethod}`;
    const idempotencyKey = readOrCreateIdempotencyKey(idempotencySignature);

    try {
      const res = await orderService.createOrder(
        {
          shippingAddressId: selectedAddressId,
          deliveryMethod,
          paymentMethod,
          idempotencyKey,
        },
        idempotencyKey,
      );
      clearStoredIdempotencyKey();
      retryCart();
      router.push(`/confirmation?orderId=${encodeURIComponent(res.order.id)}`);
    } catch (err: unknown) {
      orderSubmittedRef.current = false;
      setIsPlacingOrder(false);
      const message = getApiErrorMessage(
        err,
        "Unable to place your order. Please review your bag and try again.",
      );
      setOrderError(message);
      // Re-sync cart and server checkout summary if stock/price changed (409 or 400).
      if (err instanceof ApiError && (err.status === 409 || err.status === 400)) {
        retryCart();
        void runServerValidation(selectedAddressId, deliveryMethod);
      }
    }
  }

  if (authLoading || (isAuthenticated && cartLoading)) {
    return (
      <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 md:px-8 lg:px-page-margin lg:py-8">
        <LoadingState label="Loading checkout..." />
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 md:px-8 lg:px-page-margin lg:py-8">
        <div className="flex flex-col items-center justify-center rounded-lg border border-light-outline-variant bg-light-surface-container-lowest px-6 py-16 text-center sm:py-20">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-light-primary-container/60 text-electric-blue">
            <Lock className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-headline-md font-semibold text-deep-charcoal lg:text-headline-lg">
            Sign in to check out
          </h1>
          <p className="mt-2 max-w-md text-body-md text-light-on-surface-variant">
            Checkout requires an authenticated ShopSphere account so your
            shipping address, cart, and orders remain secure.
          </p>
          <Link
            href="/auth/sign-in?returnTo=/checkout"
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-electric-blue px-7 py-3 text-label-lg font-semibold text-light-on-primary hover:opacity-90"
          >
            <span>Sign In</span>
            <ArrowRight className="h-[18px] w-[18px]" aria-hidden="true" />
          </Link>
        </div>
      </main>
    );
  }

  if (cartError) {
    return (
      <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 md:px-8 lg:px-page-margin lg:py-8">
        <ErrorState
          title="Unable to load your shopping bag"
          message={cartError}
          onRetry={retryCart}
        />
      </main>
    );
  }

  if (cartItems.length === 0 && !isPlacingOrder) {
    return (
      <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 md:px-8 lg:px-page-margin lg:py-8">
        <div className="flex flex-col items-center justify-center rounded-lg border border-light-outline-variant bg-light-surface-container-lowest px-6 py-16 text-center sm:py-20">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-light-surface-container-low text-light-on-surface-variant">
            <ShoppingBag className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-headline-md font-semibold text-deep-charcoal lg:text-headline-lg">
            Your bag is empty
          </h1>
          <p className="mt-2 max-w-md text-body-md text-light-on-surface-variant">
            Add at least one product to your shopping bag before starting checkout.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/shop"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-electric-blue px-7 py-3 text-label-lg font-semibold text-light-on-primary hover:opacity-90"
            >
              <span>Browse Products</span>
              <ArrowRight className="h-[18px] w-[18px]" aria-hidden="true" />
            </Link>
            <Link
              href="/cart"
              className="inline-flex items-center justify-center rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-6 py-3 text-label-lg font-semibold text-deep-charcoal hover:border-deep-charcoal"
            >
              View Shopping Bag
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const selectedAddress = addresses.find((a) => a.id === selectedAddressId) ?? null;

  return (
    <main
      id="top"
      className="mx-auto max-w-[1440px] space-y-6 px-4 py-5 md:px-8 lg:space-y-8 lg:px-page-margin lg:py-8"
    >
      {/* Breadcrumb + Security Label */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-body-sm text-light-on-surface-variant"
        >
          <Link href="/" className="hover:text-deep-charcoal">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/cart" className="hover:text-deep-charcoal">
            Shopping Cart
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-deep-charcoal">Checkout</span>
        </nav>

        <span className="inline-flex items-center gap-1.5 text-label-md font-medium text-light-success">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>Server-Validated Checkout</span>
        </span>
      </div>

      {/* Honest Payment Disclosure Banner */}
      <div
        role="note"
        className="flex items-start gap-2.5 rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest px-4 py-3 text-body-sm text-light-on-surface-variant"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-electric-blue" aria-hidden="true" />
        <p>
          <span className="font-semibold text-deep-charcoal">Payment Notice:</span>{" "}
          Orders are persisted to Neon PostgreSQL with server-calculated totals and
          atomic stock deduction, but no real payment gateway is connected. Payment
          status is recorded as <span className="font-semibold">pending</span>. Do
          not enter real card details.
        </p>
      </div>

      {hasAvailabilityIssues && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[8px] border border-light-error/30 bg-light-error-container/40 px-4 py-3 text-body-sm text-deep-charcoal"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-light-error"
            aria-hidden="true"
          />
          <p>
            One or more items in your bag are out of stock or exceed current
            availability. Please{" "}
            <Link href="/cart" className="font-semibold text-electric-blue underline">
              update your shopping bag
            </Link>{" "}
            before placing your order.
          </p>
        </div>
      )}

      {/* Progress Stepper — Desktop */}
      <nav
        aria-label="Checkout progress"
        className="hidden rounded-lg border border-light-outline-variant bg-light-surface-container-lowest px-6 py-4 lg:block"
      >
        <ol className="grid grid-cols-4 gap-4">
          {STEP_META.map((item) => {
            const isCurrent = item.id === step;
            const isDone = item.id < step;
            const canJump = item.id <= maxReachedStep && item.id !== step;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  disabled={!canJump}
                  aria-current={isCurrent ? "step" : undefined}
                  onClick={() => canJump && setStep(item.id)}
                  className="flex w-full items-center gap-3 text-left disabled:cursor-default"
                >
                  <span
                    className={
                      isCurrent
                        ? "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-electric-blue text-label-md font-semibold text-light-on-primary tabular-nums"
                        : isDone
                          ? "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-light-success-container text-light-on-success-container"
                          : "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-light-surface-container-low text-label-md font-semibold text-light-on-surface-variant tabular-nums"
                    }
                  >
                    {isDone ? (
                      <Check className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      item.id
                    )}
                  </span>
                  <span
                    className={
                      isCurrent
                        ? "text-label-lg font-semibold text-deep-charcoal"
                        : "text-label-lg font-medium text-light-on-surface-variant"
                    }
                  >
                    {item.label}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Mobile Compact Stepper */}
      <div className="space-y-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-4 lg:hidden">
        <div className="flex items-center justify-between text-label-md">
          <span className="font-semibold text-electric-blue">
            Step {step} of 4: {STEP_META[step - 1]!.label}
          </span>
          <span className="font-medium text-light-on-surface-variant tabular-nums">
            {step * 25}%
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-light-surface-container-low">
          <div
            className="h-full rounded-full bg-electric-blue transition-all duration-200"
            style={{ width: `${step * 25}%` }}
          />
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
        <section className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 lg:col-span-8 lg:p-8">
          {/* STEP 1 — SHIPPING ADDRESS */}
          {step === 1 && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-light-outline-variant pb-4">
                <h1 className="text-title-lg font-semibold text-deep-charcoal lg:text-headline-md">
                  1. Shipping Address
                </h1>
                {!showNewAddressForm && (
                  <button
                    type="button"
                    onClick={() => setShowNewAddressForm(true)}
                    className="inline-flex items-center gap-1 text-label-md font-semibold text-electric-blue hover:underline"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Add New Address</span>
                  </button>
                )}
              </div>

              {(addressActionError || validationError) && (
                <div
                  role="alert"
                  className="rounded-[8px] border border-light-error/30 bg-light-error-container/40 px-4 py-3 text-body-sm text-deep-charcoal"
                >
                  {addressActionError || validationError}
                </div>
              )}

              {addressesLoading ? (
                <LoadingState label="Loading your saved addresses..." />
              ) : addressesError ? (
                <ErrorState
                  title="Unable to load saved addresses"
                  message={addressesError}
                />
              ) : (
                <>
                  {addresses.length > 0 && (
                    <fieldset className="space-y-3">
                      <legend className="sr-only">
                        Select a saved shipping address
                      </legend>
                      {addresses.map((address) => {
                        const selected = address.id === selectedAddressId;
                        return (
                          <label
                            key={address.id}
                            className={
                              selected
                                ? "flex cursor-pointer items-start gap-3 rounded-[8px] border-2 border-electric-blue bg-light-primary-container/30 p-4"
                                : "flex cursor-pointer items-start gap-3 rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-4 hover:border-deep-charcoal"
                            }
                          >
                            <input
                              type="radio"
                              name="shipping-address"
                              value={address.id}
                              checked={selected}
                              onChange={() => {
                                setSelectedAddressId(address.id);
                                setAddressActionError(null);
                              }}
                              className="mt-1 h-4 w-4 accent-electric-blue"
                            />
                            <div className="space-y-0.5 text-body-sm">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-deep-charcoal">
                                  {address.recipientName}
                                </span>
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
                              <p className="text-light-on-surface-variant">
                                {address.line1}
                                {address.line2 ? `, ${address.line2}` : ""},{" "}
                                {address.city}
                                {address.state ? `, ${address.state}` : ""}{" "}
                                {address.postalCode},{" "}
                                {countryCodeToName(address.countryCode)}
                              </p>
                              {address.phone && (
                                <p className="text-light-on-surface-variant">
                                  {address.phone}
                                </p>
                              )}
                            </div>
                          </label>
                        );
                      })}
                    </fieldset>
                  )}

                  {showNewAddressForm && (
                    <form
                      onSubmit={(e) => void handleCreateAddress(e)}
                      noValidate
                      className="space-y-4 rounded-[8px] border border-light-outline-variant bg-warm-ivory p-4 sm:p-5"
                    >
                      <div className="flex items-center justify-between">
                        <h2 className="text-title-md font-semibold text-deep-charcoal">
                          New Shipping Address
                        </h2>
                        {addresses.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setShowNewAddressForm(false)}
                            className="text-label-sm font-semibold text-light-on-surface-variant hover:text-deep-charcoal"
                          >
                            Cancel
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1">
                          <label htmlFor="new-recipient" className="block text-label-md font-medium text-deep-charcoal">
                            Recipient Name *
                          </label>
                          <input
                            id="new-recipient"
                            type="text"
                            value={newAddress.recipientName}
                            onChange={(e) =>
                              setNewAddress((p) => ({
                                ...p,
                                recipientName: e.target.value,
                              }))
                            }
                            className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest px-3 text-body-md text-deep-charcoal"
                          />
                          {addressFormErrors.recipientName && (
                            <p role="alert" className="text-body-sm text-light-error">
                              {addressFormErrors.recipientName}
                            </p>
                          )}
                        </div>

                        <div className="space-y-1">
                          <label htmlFor="new-phone" className="block text-label-md font-medium text-deep-charcoal">
                            Phone Number
                          </label>
                          <input
                            id="new-phone"
                            type="tel"
                            value={newAddress.phone}
                            onChange={(e) =>
                              setNewAddress((p) => ({ ...p, phone: e.target.value }))
                            }
                            className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest px-3 text-body-md text-deep-charcoal"
                          />
                          {addressFormErrors.phone && (
                            <p role="alert" className="text-body-sm text-light-error">
                              {addressFormErrors.phone}
                            </p>
                          )}
                        </div>

                        <div className="space-y-1 sm:col-span-2">
                          <label htmlFor="new-line1" className="block text-label-md font-medium text-deep-charcoal">
                            Street Address *
                          </label>
                          <input
                            id="new-line1"
                            type="text"
                            value={newAddress.line1}
                            onChange={(e) =>
                              setNewAddress((p) => ({ ...p, line1: e.target.value }))
                            }
                            className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest px-3 text-body-md text-deep-charcoal"
                          />
                          {addressFormErrors.line1 && (
                            <p role="alert" className="text-body-sm text-light-error">
                              {addressFormErrors.line1}
                            </p>
                          )}
                        </div>

                        <div className="space-y-1">
                          <label htmlFor="new-city" className="block text-label-md font-medium text-deep-charcoal">
                            City *
                          </label>
                          <input
                            id="new-city"
                            type="text"
                            value={newAddress.city}
                            onChange={(e) =>
                              setNewAddress((p) => ({ ...p, city: e.target.value }))
                            }
                            className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest px-3 text-body-md text-deep-charcoal"
                          />
                          {addressFormErrors.city && (
                            <p role="alert" className="text-body-sm text-light-error">
                              {addressFormErrors.city}
                            </p>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label htmlFor="new-state" className="block text-label-md font-medium text-deep-charcoal">
                              State
                            </label>
                            <input
                              id="new-state"
                              type="text"
                              value={newAddress.state}
                              onChange={(e) =>
                                setNewAddress((p) => ({ ...p, state: e.target.value }))
                              }
                              className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest px-3 text-body-md text-deep-charcoal"
                            />
                          </div>
                          <div className="space-y-1">
                            <label htmlFor="new-postal" className="block text-label-md font-medium text-deep-charcoal">
                              Postal Code *
                            </label>
                            <input
                              id="new-postal"
                              type="text"
                              value={newAddress.postalCode}
                              onChange={(e) =>
                                setNewAddress((p) => ({
                                  ...p,
                                  postalCode: e.target.value,
                                }))
                              }
                              className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest px-3 text-body-md text-deep-charcoal"
                            />
                            {addressFormErrors.postalCode && (
                              <p role="alert" className="text-body-sm text-light-error">
                                {addressFormErrors.postalCode}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label htmlFor="new-country" className="block text-label-md font-medium text-deep-charcoal">
                            Country *
                          </label>
                          <select
                            id="new-country"
                            value={countryCodeToName(newAddress.countryCode)}
                            onChange={(e) =>
                              setNewAddress((p) => ({
                                ...p,
                                countryCode: countryNameToCode(e.target.value),
                              }))
                            }
                            className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest px-3 text-body-md text-deep-charcoal"
                          >
                            {COUNTRIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label htmlFor="new-label" className="block text-label-md font-medium text-deep-charcoal">
                            Label
                          </label>
                          <input
                            id="new-label"
                            type="text"
                            value={newAddress.label}
                            onChange={(e) =>
                              setNewAddress((p) => ({ ...p, label: e.target.value }))
                            }
                            placeholder="Home, Office"
                            className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest px-3 text-body-md text-deep-charcoal"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={savingAddress}
                        className="inline-flex h-10 items-center justify-center rounded-full bg-deep-charcoal px-6 text-label-md font-semibold text-light-on-secondary hover:opacity-90 disabled:opacity-60"
                      >
                        {savingAddress ? "Saving Address..." : "Save & Use Address"}
                      </button>
                    </form>
                  )}
                </>
              )}

              <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-light-outline-variant pt-5 sm:flex-row sm:items-center">
                <Link
                  href="/cart"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-light-outline-variant px-5 py-2.5 text-label-lg font-semibold text-deep-charcoal hover:border-deep-charcoal"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back to Cart</span>
                </Link>
                <button
                  type="button"
                  disabled={
                    !selectedAddressId || validatingCheckout || hasAvailabilityIssues
                  }
                  onClick={() => void handleContinueFromShipping()}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-electric-blue px-7 py-2.5 text-label-lg font-semibold text-light-on-primary hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span>
                    {validatingCheckout
                      ? "Validating..."
                      : "Continue to Delivery"}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2 — DELIVERY METHOD */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="border-b border-light-outline-variant pb-4">
                <h1 className="text-title-lg font-semibold text-deep-charcoal lg:text-headline-md">
                  2. Delivery Method
                </h1>
                <p className="mt-1 text-body-sm text-light-on-surface-variant">
                  Shipping fees are calculated by the server using StoreSettings.
                </p>
              </div>

              {validationError && (
                <div
                  role="alert"
                  className="rounded-[8px] border border-light-error/30 bg-light-error-container/40 px-4 py-3 text-body-sm text-deep-charcoal"
                >
                  {validationError}
                </div>
              )}

              <fieldset className="space-y-3">
                <legend className="sr-only">Choose delivery method</legend>
                {(
                  [
                    {
                      id: "standard" as const,
                      label: "Standard Delivery",
                      description: "Estimated 4–6 business days",
                      Icon: Truck,
                    },
                    {
                      id: "express" as const,
                      label: "Express Delivery",
                      description: "Estimated 1–2 business days",
                      Icon: Zap,
                    },
                  ] as const
                ).map(({ id, label, description, Icon }) => {
                  const selected = deliveryMethod === id;
                  return (
                    <label
                      key={id}
                      className={
                        selected
                          ? "flex cursor-pointer items-start gap-4 rounded-[8px] border-2 border-electric-blue bg-light-primary-container/35 p-4"
                          : "flex cursor-pointer items-start gap-4 rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-4 hover:border-deep-charcoal"
                      }
                    >
                      <input
                        type="radio"
                        name="delivery-method"
                        value={id}
                        checked={selected}
                        onChange={() => void handleDeliverySelect(id)}
                        className="mt-1 h-4 w-4 accent-electric-blue"
                      />
                      <div className="flex-1 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 text-title-md font-semibold text-deep-charcoal">
                            <Icon
                              className="h-4 w-4 text-electric-blue"
                              aria-hidden="true"
                            />
                            {label}
                          </span>
                          {selected && checkoutSummary && (
                            <span className="text-label-lg font-semibold text-deep-charcoal tabular-nums">
                              {checkoutSummary.shippingCents === 0
                                ? "Free"
                                : formatCents(
                                    checkoutSummary.shippingCents,
                                    checkoutSummary.currency,
                                  )}
                            </span>
                          )}
                        </div>
                        <p className="text-body-sm text-light-on-surface-variant">
                          {description}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </fieldset>

              {checkoutSummary?.shippingAssumption && (
                <p className="text-body-sm text-light-on-surface-variant">
                  {checkoutSummary.shippingAssumption}
                </p>
              )}

              <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-light-outline-variant pt-5 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-light-outline-variant px-5 py-2.5 text-label-lg font-semibold text-deep-charcoal hover:border-deep-charcoal"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back to Address</span>
                </button>
                <button
                  type="button"
                  disabled={validatingCheckout}
                  onClick={() => void handleContinueFromDelivery()}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-electric-blue px-7 py-2.5 text-label-lg font-semibold text-light-on-primary hover:opacity-90 disabled:opacity-50"
                >
                  <span>
                    {validatingCheckout ? "Calculating..." : "Continue to Payment"}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3 — PAYMENT METHOD */}
          {step === 3 && (
            <div className="space-y-6">
              <div className="border-b border-light-outline-variant pb-4">
                <h1 className="text-title-lg font-semibold text-deep-charcoal lg:text-headline-md">
                  3. Payment Method
                </h1>
                <p className="mt-1 text-body-sm text-light-on-surface-variant">
                  No real payment gateway is connected. All orders are recorded with
                  payment status <span className="font-semibold">pending</span>.
                </p>
              </div>

              <div
                role="note"
                className="flex items-start gap-2.5 rounded-[8px] border border-champagne-gold/60 bg-champagne-gold/15 p-3.5 text-body-sm text-deep-charcoal"
              >
                <Lock
                  className="mt-0.5 h-4 w-4 shrink-0 text-on-champagne-gold"
                  aria-hidden="true"
                />
                <p>
                  ShopSphere intentionally does{" "}
                  <span className="font-semibold">not</span> collect card numbers,
                  expiry dates, or CVV codes. Select a supported option below.
                </p>
              </div>

              <fieldset className="space-y-3">
                <legend className="sr-only">Choose payment method</legend>
                <label
                  className={
                    paymentMethod === "simulated_card"
                      ? "flex cursor-pointer items-start gap-4 rounded-[8px] border-2 border-electric-blue bg-light-primary-container/35 p-4"
                      : "flex cursor-pointer items-start gap-4 rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-4 hover:border-deep-charcoal"
                  }
                >
                  <input
                    type="radio"
                    name="payment-method"
                    value="simulated_card"
                    checked={paymentMethod === "simulated_card"}
                    onChange={() => setPaymentMethod("simulated_card")}
                    className="mt-1 h-4 w-4 accent-electric-blue"
                  />
                  <div className="flex-1 space-y-1">
                    <span className="inline-flex items-center gap-2 text-title-md font-semibold text-deep-charcoal">
                      <CreditCard
                        className="h-4 w-4 text-electric-blue"
                        aria-hidden="true"
                      />
                      Simulated Card Payment
                    </span>
                    <p className="text-body-sm text-light-on-surface-variant">
                      Records your order with payment status set to pending. No
                      charge is made.
                    </p>
                  </div>
                </label>

                <label
                  className={
                    checkoutSummary && !checkoutSummary.codEnabled
                      ? "flex cursor-not-allowed items-start gap-4 rounded-[8px] border border-light-outline-variant bg-light-surface-container-low p-4 opacity-60"
                      : paymentMethod === "cod"
                        ? "flex cursor-pointer items-start gap-4 rounded-[8px] border-2 border-electric-blue bg-light-primary-container/35 p-4"
                        : "flex cursor-pointer items-start gap-4 rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-4 hover:border-deep-charcoal"
                  }
                >
                  <input
                    type="radio"
                    name="payment-method"
                    value="cod"
                    disabled={checkoutSummary !== null && !checkoutSummary.codEnabled}
                    checked={paymentMethod === "cod"}
                    onChange={() => setPaymentMethod("cod")}
                    className="mt-1 h-4 w-4 accent-electric-blue"
                  />
                  <div className="flex-1 space-y-1">
                    <span className="inline-flex items-center gap-2 text-title-md font-semibold text-deep-charcoal">
                      <Banknote
                        className="h-4 w-4 text-electric-blue"
                        aria-hidden="true"
                      />
                      Cash on Delivery (COD)
                    </span>
                    <p className="text-body-sm text-light-on-surface-variant">
                      {checkoutSummary && !checkoutSummary.codEnabled
                        ? "Currently disabled in store settings."
                        : "Pay upon delivery. Payment status starts as pending."}
                    </p>
                  </div>
                </label>
              </fieldset>

              <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-light-outline-variant pt-5 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-light-outline-variant px-5 py-2.5 text-label-lg font-semibold text-deep-charcoal hover:border-deep-charcoal"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back to Delivery</span>
                </button>
                <button
                  type="button"
                  onClick={() => advanceToStep(4)}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-electric-blue px-7 py-2.5 text-label-lg font-semibold text-light-on-primary hover:opacity-90"
                >
                  <span>Review Order</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4 — REVIEW ORDER */}
          {step === 4 && (
            <div className="space-y-6">
              <div className="border-b border-light-outline-variant pb-4">
                <h1 className="text-title-lg font-semibold text-deep-charcoal lg:text-headline-md">
                  4. Review Your Order
                </h1>
                <p className="mt-1 text-body-sm text-light-on-surface-variant">
                  Confirm server-validated totals below before placing your order.
                </p>
              </div>

              {(orderError || validationError) && (
                <div
                  role="alert"
                  className="rounded-[8px] border border-light-error/30 bg-light-error-container/40 px-4 py-3 text-body-sm text-deep-charcoal"
                >
                  {orderError || validationError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="flex flex-col justify-between gap-3 rounded-[8px] border border-light-outline-variant bg-warm-ivory p-4 text-body-sm">
                  <div className="space-y-1">
                    <h2 className="text-label-lg font-semibold text-deep-charcoal">
                      Shipping Address
                    </h2>
                    {selectedAddress && (
                      <>
                        <p className="font-medium text-deep-charcoal">
                          {selectedAddress.recipientName}
                        </p>
                        <p className="text-light-on-surface-variant">
                          {selectedAddress.line1}
                          {selectedAddress.line2 ? `, ${selectedAddress.line2}` : ""}
                        </p>
                        <p className="text-light-on-surface-variant">
                          {selectedAddress.city}
                          {selectedAddress.state ? `, ${selectedAddress.state}` : ""}{" "}
                          {selectedAddress.postalCode}
                        </p>
                        <p className="text-light-on-surface-variant">
                          {countryCodeToName(selectedAddress.countryCode)}
                        </p>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="self-start text-label-md font-semibold text-electric-blue hover:underline"
                  >
                    Edit Address
                  </button>
                </div>

                <div className="flex flex-col justify-between gap-3 rounded-[8px] border border-light-outline-variant bg-warm-ivory p-4 text-body-sm">
                  <div className="space-y-1">
                    <h2 className="text-label-lg font-semibold text-deep-charcoal">
                      Delivery Method
                    </h2>
                    <p className="font-medium text-deep-charcoal">
                      {deliveryMethod === "express"
                        ? "Express Delivery"
                        : "Standard Delivery"}
                    </p>
                    {checkoutSummary && (
                      <p className="font-medium text-deep-charcoal tabular-nums">
                        {checkoutSummary.shippingCents === 0
                          ? "Free"
                          : formatCents(
                              checkoutSummary.shippingCents,
                              checkoutSummary.currency,
                            )}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="self-start text-label-md font-semibold text-electric-blue hover:underline"
                  >
                    Edit Delivery
                  </button>
                </div>

                <div className="flex flex-col justify-between gap-3 rounded-[8px] border border-light-outline-variant bg-warm-ivory p-4 text-body-sm">
                  <div className="space-y-1">
                    <h2 className="text-label-lg font-semibold text-deep-charcoal">
                      Payment Method
                    </h2>
                    <p className="font-medium text-deep-charcoal">
                      {paymentMethod === "cod"
                        ? "Cash on Delivery"
                        : "Simulated Card Payment"}
                    </p>
                    <p className="text-light-on-surface-variant">
                      Status: pending (no real charge)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="self-start text-label-md font-semibold text-electric-blue hover:underline"
                  >
                    Edit Payment
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <h2 className="text-title-md font-semibold text-deep-charcoal">
                  Items ({checkoutSummary?.itemCount ?? cartCount})
                </h2>
                <ul className="divide-y divide-light-surface-container-low rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest">
                  {(checkoutSummary?.items ?? []).map((item) => (
                    <li key={item.cartItemId} className="flex items-center gap-4 p-3.5">
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest">
                        <Image
                          src={item.imageUrl ?? FALLBACK_ORDER_IMAGE}
                          alt={item.name}
                          fill
                          sizes="56px"
                          className="object-contain p-1"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-label-lg font-semibold text-deep-charcoal">
                          {item.name}
                        </p>
                        <p className="text-body-sm text-light-on-surface-variant tabular-nums">
                          {[
                            item.variantLabel,
                            `Qty ${item.quantity}`,
                            `${formatCents(item.unitPriceCents)} each`,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <span className="shrink-0 text-label-lg font-semibold text-deep-charcoal tabular-nums">
                        {formatCents(item.lineTotalCents)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-light-outline-variant pt-5 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-light-outline-variant px-5 py-2.5 text-label-lg font-semibold text-deep-charcoal hover:border-deep-charcoal"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back to Payment</span>
                </button>
                <button
                  type="button"
                  disabled={
                    isPlacingOrder ||
                    validatingCheckout ||
                    !checkoutSummary ||
                    hasAvailabilityIssues
                  }
                  onClick={() => void handlePlaceOrder()}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-electric-blue px-8 py-3 text-label-lg font-semibold text-light-on-primary hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  <span>{isPlacingOrder ? "Placing Order..." : "Place Order"}</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Right: Sticky Server-Calculated Order Summary */}
        <aside
          aria-label="Order Summary"
          className="space-y-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 lg:sticky lg:top-24 lg:col-span-4"
        >
          <div className="flex items-baseline justify-between">
            <h2 className="text-title-lg font-semibold text-deep-charcoal">
              Order Summary
            </h2>
            <span className="text-body-sm text-light-on-surface-variant tabular-nums">
              {checkoutSummary?.itemCount ?? cartCount}{" "}
              {(checkoutSummary?.itemCount ?? cartCount) === 1 ? "item" : "items"}
            </span>
          </div>

          <dl className="space-y-2.5 border-t border-light-outline-variant pt-4 text-body-sm tabular-nums">
            <div className="flex justify-between">
              <dt className="text-light-on-surface-variant">Subtotal</dt>
              <dd className="font-medium text-deep-charcoal">
                {checkoutSummary
                  ? formatCents(
                      checkoutSummary.subtotalCents,
                      checkoutSummary.currency,
                    )
                  : `$${cartSubtotal.toFixed(2)}`}
              </dd>
            </div>
            {checkoutSummary && checkoutSummary.discountCents > 0 && (
              <div className="flex justify-between">
                <dt className="text-light-on-surface-variant">Discount</dt>
                <dd className="font-medium text-light-success">
                  -
                  {formatCents(
                    checkoutSummary.discountCents,
                    checkoutSummary.currency,
                  )}
                </dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-light-on-surface-variant">Shipping</dt>
              <dd className="font-medium text-deep-charcoal">
                {checkoutSummary
                  ? checkoutSummary.shippingCents === 0
                    ? "Free"
                    : formatCents(
                        checkoutSummary.shippingCents,
                        checkoutSummary.currency,
                      )
                  : "Calculated next"}
              </dd>
            </div>
            {checkoutSummary && checkoutSummary.taxCents > 0 && (
              <div className="flex justify-between">
                <dt className="text-light-on-surface-variant">Tax</dt>
                <dd className="font-medium text-deep-charcoal">
                  {formatCents(checkoutSummary.taxCents, checkoutSummary.currency)}
                </dd>
              </div>
            )}
            <div className="flex justify-between border-t border-light-outline-variant pt-3 text-title-md font-semibold text-deep-charcoal">
              <dt>Total</dt>
              <dd>
                {checkoutSummary
                  ? formatCents(
                      checkoutSummary.totalCents,
                      checkoutSummary.currency,
                    )
                  : "Pending validation"}
              </dd>
            </div>
          </dl>

          <p className="text-body-sm text-light-on-surface-variant">
            All prices, shipping fees, and stock are validated on the server.
          </p>
        </aside>
      </div>
    </main>
  );
}
