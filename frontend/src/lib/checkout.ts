import {
  DEMO_FLAT_SHIPPING,
  FREE_SHIPPING_THRESHOLD,
} from "@/components/storefront";
import type {
  DeliveryMethodId,
  DeliveryOption,
  PaymentOption,
  ShippingAddress,
  ShippingFieldErrors,
} from "@/types/checkout";

export const EMPTY_SHIPPING_ADDRESS: ShippingAddress = {
  fullName: "",
  email: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "United States",
};

export const COUNTRIES = [
  "United States",
  "Canada",
  "United Kingdom",
  "India",
  "Germany",
  "France",
  "Australia",
  "Singapore",
] as const;

export const DELIVERY_OPTIONS: DeliveryOption[] = [
  {
    id: "standard",
    label: "Standard Delivery (Demo Estimate)",
    description: "5–7 business days · Tracked international ground dispatch",
    estimatedDateLabel: "Dec 29 – Dec 31, 2026",
    demoCost: (discountedSubtotal: number) =>
      discountedSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : DEMO_FLAT_SHIPPING,
  },
  {
    id: "express",
    label: "Express Delivery (Demo Estimate)",
    description: "2 business days · Priority air courier handling",
    estimatedDateLabel: "Dec 24, 2026",
    demoCost: () => 19.95,
  },
];

export const PAYMENT_OPTIONS: PaymentOption[] = [
  {
    id: "simulated_card",
    label: "Simulated Card Payment (Demo Only)",
    summary:
      "Simulates a successful card checkout without collecting any card number, expiry date, or CVV.",
    confirmationLabel: "Simulated Card (Demo — Not Charged)",
  },
  {
    id: "cash_on_delivery",
    label: "Cash on Delivery (Demo Option)",
    summary:
      "Preview pay-on-delivery selection. No real courier booking or cash collection is scheduled.",
    confirmationLabel: "Cash on Delivery (Demo — No Charge)",
  },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^[+\d\s().-]{7,20}$/;

export function validateShippingAddress(
  address: ShippingAddress,
): ShippingFieldErrors {
  const errors: ShippingFieldErrors = {};

  if (address.fullName.trim().length < 2) {
    errors.fullName = "Please enter your full name.";
  }

  if (!address.email.trim()) {
    errors.email = "Please enter your email address.";
  } else if (!EMAIL_PATTERN.test(address.email.trim())) {
    errors.email = "Please enter a valid email address.";
  }

  if (!address.phone.trim()) {
    errors.phone = "Please enter a contact phone number.";
  } else if (!PHONE_PATTERN.test(address.phone.trim())) {
    errors.phone = "Please enter a valid phone number.";
  }

  if (address.line1.trim().length < 4) {
    errors.line1 = "Please enter your street address.";
  }

  if (address.city.trim().length < 2) {
    errors.city = "Please enter your city.";
  }

  if (address.state.trim().length < 2) {
    errors.state = "Please enter your state or province.";
  }

  if (address.postalCode.trim().length < 3) {
    errors.postalCode = "Please enter a valid postal / ZIP code.";
  }

  if (!address.country.trim()) {
    errors.country = "Please select your country.";
  }

  return errors;
}

export function getDeliveryOption(id: DeliveryMethodId): DeliveryOption {
  return DELIVERY_OPTIONS.find((opt) => opt.id === id) ?? DELIVERY_OPTIONS[0]!;
}

export function formatCurrency(amount: number): string {
  return `$${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function generateDemoOrderReference(): string {
  const numeric = Math.floor(10000 + Math.random() * 90000);
  return `SS-DEMO-${numeric}`;
}

export function formatOrderDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
