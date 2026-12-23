import type { CartLineItem } from "@/components/storefront";

export type DeliveryMethodId = "standard" | "express";
export type PaymentMethodId = "simulated_card" | "cash_on_delivery";
export type CheckoutStep = 1 | 2 | 3 | 4;

export interface ShippingAddress {
  fullName: string;
  email: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export type ShippingFieldErrors = Partial<Record<keyof ShippingAddress, string>>;

export interface DeliveryOption {
  id: DeliveryMethodId;
  label: string;
  description: string;
  estimatedDateLabel: string;
  demoCost: (discountedSubtotal: number) => number;
}

export interface PaymentOption {
  id: PaymentMethodId;
  label: string;
  summary: string;
  confirmationLabel: string;
}

export interface DemoOrderConfirmation {
  orderRef: string;
  orderDateLabel: string;
  createdAtIso: string;
  shipping: ShippingAddress;
  deliveryMethod: DeliveryMethodId;
  deliveryLabel: string;
  estimatedDelivery: string;
  paymentMethod: PaymentMethodId;
  paymentLabel: string;
  items: CartLineItem[];
  couponCode: string | null;
  subtotal: number;
  discountAmount: number;
  shippingCost: number;
  total: number;
}
