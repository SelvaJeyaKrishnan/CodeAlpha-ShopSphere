export type AdminProductStatus = "published" | "draft";
export type AdminStockStatus = "in_stock" | "low_stock" | "out_of_stock";

export interface AdminProductSpec {
  label: string;
  value: string;
}

export interface AdminProduct {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: string;
  description: string;
  regularPrice: number;
  discountPrice: number | null;
  stock: number;
  reorderThreshold: number;
  status: AdminProductStatus;
  imageUrl: string;
  imageAlt: string;
  specs: AdminProductSpec[];
  updatedAt: string;
}

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  productCount: number;
  isActive: boolean;
  imageUrl: string;
  imageAlt: string;
}

export type AdminPaymentStatus = "paid" | "pending" | "refunded";
export type AdminDeliveryStatus =
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface AdminOrderItem {
  sku: string;
  name: string;
  variant: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
}

export interface AdminOrder {
  id: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  date: string;
  placedAtLabel: string;
  subtotal: number;
  shipping: number;
  total: number;
  paymentStatus: AdminPaymentStatus;
  paymentMethodLabel: string;
  deliveryStatus: AdminDeliveryStatus;
  shippingAddress: {
    line1: string;
    cityStateZip: string;
    country: string;
  };
  items: AdminOrderItem[];
  trackingNote: string;
}

export type AdminCustomerTier = "vip" | "active" | "new";

export interface AdminCustomer {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  joinedDate: string;
  ordersCount: number;
  totalSpend: number;
  tier: AdminCustomerTier;
  recentOrderIds: string[];
}

export interface AdminStoreSettings {
  storeName: string;
  supportEmail: string;
  defaultCurrency: "USD" | "EUR" | "GBP" | "INR";
  taxRatePercent: string;
  freeExpressThreshold: boolean;
  enableCashOnDelivery: boolean;
}

export interface AdminProfile {
  fullName: string;
  email: string;
  phone: string;
  roleLabel: string;
}
