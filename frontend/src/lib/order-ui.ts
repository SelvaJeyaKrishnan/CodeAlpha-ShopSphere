import type { ApiOrderStatus, ApiPaymentStatus } from "@/types/api";

export const FALLBACK_ORDER_IMAGE = "/images/prod_headphones.png";

export function formatCents(cents: number, currency = "USD"): string {
  const amount = cents / 100;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `$${amount.toFixed(2)}`;
  }
}

export function formatIsoDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const ORDER_STATUS_BADGES: Record<
  ApiOrderStatus,
  { label: string; badgeClass: string }
> = {
  pending: {
    label: "Pending",
    badgeClass: "bg-champagne-gold/25 text-on-champagne-gold",
  },
  confirmed: {
    label: "Confirmed",
    badgeClass: "bg-light-primary-container text-electric-blue",
  },
  processing: {
    label: "Processing",
    badgeClass: "bg-light-primary-container text-electric-blue",
  },
  shipped: {
    label: "Shipped",
    badgeClass: "bg-light-primary-container text-electric-blue",
  },
  delivered: {
    label: "Delivered",
    badgeClass: "bg-light-success-container text-light-on-success-container",
  },
  cancelled: {
    label: "Cancelled",
    badgeClass: "bg-light-error-container text-light-on-error-container",
  },
  refunded: {
    label: "Refunded",
    badgeClass: "bg-light-surface-container-low text-light-on-surface-variant",
  },
};

export function getPaymentStatusDisplay(status: ApiPaymentStatus): string {
  switch (status) {
    case "paid":
      return "Paid";
    case "failed":
      return "Failed";
    case "refunded":
      return "Refunded";
    case "pending":
    default:
      return "Pending (no real payment processed)";
  }
}

export function isCancellableOrderStatus(status: ApiOrderStatus): boolean {
  return status === "pending" || status === "confirmed" || status === "processing";
}

const COUNTRY_NAME_TO_CODE: Record<string, string> = {
  "united states": "US",
  canada: "CA",
  "united kingdom": "GB",
  india: "IN",
  australia: "AU",
  germany: "DE",
  france: "FR",
  singapore: "SG",
  japan: "JP",
};

const COUNTRY_CODE_TO_NAME: Record<string, string> = {
  US: "United States",
  CA: "Canada",
  GB: "United Kingdom",
  IN: "India",
  AU: "Australia",
  DE: "Germany",
  FR: "France",
  SG: "Singapore",
  JP: "Japan",
};

export function countryNameToCode(country: string): string {
  const trimmed = country.trim();
  if (/^[A-Za-z]{2}$/.test(trimmed)) return trimmed.toUpperCase();
  return COUNTRY_NAME_TO_CODE[trimmed.toLowerCase()] ?? "US";
}

export function countryCodeToName(code: string): string {
  const upper = code.trim().toUpperCase();
  return COUNTRY_CODE_TO_NAME[upper] ?? upper;
}

export function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `ss_${crypto.randomUUID()}`;
  }
  return `ss_${Date.now()}_${Math.random().toString(36).slice(2, 14)}`;
}
