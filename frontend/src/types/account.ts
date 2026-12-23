export type AccountOrderStatus =
  | "processing"
  | "in_transit"
  | "delivered"
  | "cancelled";

export interface AccountProfile {
  fullName: string;
  email: string;
  phone: string;
  currency: "USD" | "EUR" | "GBP" | "INR";
  memberSince: string;
  locationLabel: string;
}

export interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export interface AccountPreferences {
  orderUpdates: boolean;
  promotionalOffers: boolean;
  personalizedRecommendations: boolean;
}

export interface OrderTimelineStep {
  label: string;
  detail: string;
  state: "completed" | "current" | "upcoming";
}

export interface AccountOrderItem {
  productId: string;
  slug: string;
  name: string;
  variantLabel?: string;
  imageUrl: string;
  imageAlt: string;
  unitPrice: number;
  quantity: number;
}

export interface AccountOrder {
  id: string;
  orderDate: string;
  expectedDelivery: string;
  status: AccountOrderStatus;
  paymentLabel: string;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  shippingAddress: {
    fullName: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    phone: string;
  };
  items: AccountOrderItem[];
  timeline: OrderTimelineStep[];
  isFromCheckout?: boolean;
}
