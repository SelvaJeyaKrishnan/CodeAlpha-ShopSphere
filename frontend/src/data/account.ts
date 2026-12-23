import type {
  AccountOrder,
  AccountOrderStatus,
  AccountPreferences,
  AccountProfile,
  SavedAddress,
} from "@/types/account";

export const DEFAULT_ACCOUNT_PROFILE: AccountProfile = {
  fullName: "Elena Martinez",
  email: "elena.martinez@example.com",
  phone: "+1 (415) 555-0192",
  currency: "USD",
  memberSince: "March 2024",
  locationLabel: "San Francisco, CA",
};

export const DEFAULT_SAVED_ADDRESSES: SavedAddress[] = [
  {
    id: "addr-home",
    label: "Home",
    fullName: "Elena Martinez",
    phone: "+1 (415) 555-0192",
    line1: "742 Mercer Street",
    line2: "Suite 4B",
    city: "San Francisco",
    state: "CA",
    postalCode: "94107",
    country: "United States",
    isDefault: true,
  },
  {
    id: "addr-office",
    label: "Studio Office",
    fullName: "Elena Martinez",
    phone: "+1 (415) 555-0148",
    line1: "1200 Howard Street",
    line2: "Floor 3",
    city: "San Francisco",
    state: "CA",
    postalCode: "94103",
    country: "United States",
    isDefault: false,
  },
];

export const DEFAULT_ACCOUNT_PREFERENCES: AccountPreferences = {
  orderUpdates: true,
  promotionalOffers: true,
  personalizedRecommendations: false,
};

export const CURRENCY_OPTIONS: Array<{
  value: AccountProfile["currency"];
  label: string;
}> = [
  { value: "USD", label: "USD ($)" },
  { value: "EUR", label: "EUR (€)" },
  { value: "GBP", label: "GBP (£)" },
  { value: "INR", label: "INR (₹)" },
];

export const ORDER_STATUS_META: Record<
  AccountOrderStatus,
  { label: string; badgeClass: string }
> = {
  processing: {
    label: "Processing",
    badgeClass: "bg-champagne-gold/30 text-on-champagne-gold",
  },
  in_transit: {
    label: "In Transit",
    badgeClass: "bg-light-primary-container text-light-on-primary-container",
  },
  delivered: {
    label: "Delivered",
    badgeClass: "bg-light-success-container text-light-on-success-container",
  },
  cancelled: {
    label: "Cancelled",
    badgeClass: "bg-light-error-container text-light-on-error-container",
  },
};

export const DEMO_ACCOUNT_ORDERS: AccountOrder[] = [
  {
    id: "SS-90428",
    orderDate: "Dec 22, 2026",
    expectedDelivery: "Dec 26, 2026",
    status: "in_transit",
    paymentLabel: "Simulated Card (Demo Order)",
    subtotal: 478,
    discount: 0,
    shipping: 0,
    total: 478,
    shippingAddress: {
      fullName: "Elena Martinez",
      line1: "742 Mercer Street",
      line2: "Suite 4B",
      city: "San Francisco",
      state: "CA",
      postalCode: "94107",
      country: "United States",
      phone: "+1 (415) 555-0192",
    },
    items: [
      {
        productId: "acoustic-studio-xm5",
        slug: "acoustic-studio-xm5",
        name: "Acoustic Studio XM5 Wireless Headphones",
        variantLabel: "Matte Charcoal",
        imageUrl: "/images/prod_headphones.png",
        imageAlt: "Acoustic Studio XM5 over-ear headphones",
        unitPrice: 279,
        quantity: 1,
      },
      {
        productId: "studio-airbuds-pro-2",
        slug: "studio-airbuds-pro-2",
        name: "Studio AirBuds Pro 2",
        variantLabel: "Porcelain White",
        imageUrl: "/images/prod_earbuds.png",
        imageAlt: "Studio AirBuds Pro 2 wireless earbuds",
        unitPrice: 199,
        quantity: 1,
      },
    ],
    timeline: [
      { label: "Order Placed", detail: "Dec 22, 09:15 AM", state: "completed" },
      { label: "Packed & Dispatched", detail: "Dec 23, 02:40 PM", state: "completed" },
      { label: "In Transit", detail: "Oakland Hub, CA", state: "current" },
      { label: "Expected Delivery", detail: "Dec 26, 2026", state: "upcoming" },
    ],
  },
  {
    id: "SS-89104",
    orderDate: "Nov 18, 2026",
    expectedDelivery: "Nov 22, 2026",
    status: "delivered",
    paymentLabel: "Simulated Card (Demo Order)",
    subtotal: 249,
    discount: 0,
    shipping: 0,
    total: 249,
    shippingAddress: {
      fullName: "Elena Martinez",
      line1: "742 Mercer Street",
      line2: "Suite 4B",
      city: "San Francisco",
      state: "CA",
      postalCode: "94107",
      country: "United States",
      phone: "+1 (415) 555-0192",
    },
    items: [
      {
        productId: "apex-chrono-watch-7",
        slug: "apex-chrono-watch-7",
        name: "Apex Chrono Watch 7",
        variantLabel: "Obsidian Black · 45 mm",
        imageUrl: "/images/prod_watch.png",
        imageAlt: "Apex Chrono Watch 7 smartwatch",
        unitPrice: 249,
        quantity: 1,
      },
    ],
    timeline: [
      { label: "Order Placed", detail: "Nov 18, 11:04 AM", state: "completed" },
      { label: "Packed & Dispatched", detail: "Nov 19, 03:20 PM", state: "completed" },
      { label: "In Transit", detail: "San Francisco, CA", state: "completed" },
      { label: "Delivered", detail: "Nov 22, 2026", state: "completed" },
    ],
  },
  {
    id: "SS-87412",
    orderDate: "Oct 04, 2026",
    expectedDelivery: "Oct 09, 2026",
    status: "delivered",
    paymentLabel: "Cash on Delivery (Demo Order)",
    subtotal: 78,
    discount: 0,
    shipping: 0,
    total: 78,
    shippingAddress: {
      fullName: "Elena Martinez",
      line1: "1200 Howard Street",
      line2: "Floor 3",
      city: "San Francisco",
      state: "CA",
      postalCode: "94103",
      country: "United States",
      phone: "+1 (415) 555-0148",
    },
    items: [
      {
        productId: "nomad-commuter-pack",
        slug: "nomad-commuter-pack",
        name: "Nomad Commuter Pack",
        variantLabel: "Matte Charcoal · Everyday 24L",
        imageUrl: "/images/prod_backpack.png",
        imageAlt: "Nomad Commuter Backpack in matte black",
        unitPrice: 78,
        quantity: 1,
      },
    ],
    timeline: [
      { label: "Order Placed", detail: "Oct 04, 04:12 PM", state: "completed" },
      { label: "Packed & Dispatched", detail: "Oct 05, 10:30 AM", state: "completed" },
      { label: "In Transit", detail: "San Francisco, CA", state: "completed" },
      { label: "Delivered", detail: "Oct 09, 2026", state: "completed" },
    ],
  },
];

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "SS";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}
