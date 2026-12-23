/**
 * Backend API contracts matching ShopSphere Express 5 + Prisma responses (Phases 3.2–3.6).
 * Kept strictly separate from presentation/UI mock types so integration can proceed incrementally.
 * All monetary amounts are integer cents.
 */

// --- Health ---

export interface ApiHealthResponse {
  status: "ok" | "degraded";
  service: string;
  environment: string;
  databaseConfigured: boolean;
  databaseConnected: boolean;
  timestamp: string;
}

export interface ApiMessageResponse {
  message: string;
}

export interface ApiPagination {
  currentPage: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

// --- Authentication & RBAC ---

export type ApiUserRole = "customer" | "store_admin" | "ops_manager";

export interface ApiUser {
  id: string;
  name: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: ApiUserRole;
  createdAt: string;
}

export interface ApiAuthResponse {
  user: ApiUser;
}

export interface ApiLoginRequest {
  email: string;
  password: string;
}

export interface ApiRegisterRequest {
  fullName?: string;
  name?: string;
  email: string;
  password: string;
  phone?: string;
  acceptedTerms?: boolean;
}

export interface ApiForgotPasswordRequest {
  email: string;
}

export interface ApiForgotPasswordResponse {
  message: string;
  emailDeliveryConfigured: boolean;
}

export interface ApiResetPasswordRequest {
  token: string;
  password: string;
}

// --- Catalog (Categories & Products) ---

export interface ApiCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  productCount: number;
}

export interface ApiCategoryListResponse {
  items: ApiCategory[];
}

export interface ApiCategoryResponse {
  category: ApiCategory;
}

export interface ApiProductSpec {
  label: string;
  value: string;
}

export interface ApiProduct {
  id: string;
  sku: string;
  name: string;
  slug: string;
  brand: string | null;
  description: string;
  priceCents: number;
  compareAtPriceCents: number | null;
  discountPercent: number | null;
  inStock: boolean;
  stockQuantity: number;
  imageUrls: string[];
  specs: ApiProductSpec[] | null;
  ratingAverage: number;
  reviewCount: number;
  isFeatured: boolean;
  isTrending: boolean;
  isBestSeller: boolean;
  isNew: boolean;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  createdAt: string;
}

export interface ApiProductResponse {
  product: ApiProduct;
}

export interface ApiProductListResponse {
  items: ApiProduct[];
  pagination: ApiPagination;
}

export interface ApiProductListQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  category?: string;
  minPriceCents?: number;
  maxPriceCents?: number;
  minRating?: number;
  inStock?: boolean;
  discounted?: boolean;
  trending?: boolean;
  bestseller?: boolean;
  isNew?: boolean;
  featured?: boolean;
  sort?: "featured" | "newest" | "price_asc" | "price_desc" | "rating";
}

// --- Cart ---

export type ApiCartStockWarning =
  | "out_of_stock"
  | "exceeds_stock"
  | "low_stock"
  | null;

export interface ApiCartItem {
  id: string;
  productId: string;
  quantity: number;
  selectedColor: string;
  selectedSize: string;
  unitPriceCents: number;
  lineSubtotalCents: number;
  isAvailable: boolean;
  stockWarning: ApiCartStockWarning;
  maxQuantity: number;
  product: {
    id: string;
    sku: string;
    name: string;
    slug: string;
    brand: string | null;
    imageUrl: string | null;
    priceCents: number;
    compareAtPriceCents: number | null;
    stockQuantity: number;
    isActive: boolean;
    category: {
      id: string;
      name: string;
      slug: string;
    };
  };
  createdAt: string;
  updatedAt: string;
}

export interface ApiCart {
  itemCount: number;
  subtotalCents: number;
  currency: "USD";
  hasAvailabilityIssues: boolean;
  items: ApiCartItem[];
}

export interface ApiCartResponse {
  cart: ApiCart;
}

export interface ApiAddCartItemRequest {
  productId: string;
  quantity?: number;
  selectedColor?: string;
  selectedSize?: string;
}

export interface ApiUpdateCartItemRequest {
  quantity: number;
}

// --- Wishlist ---

export interface ApiWishlistItem {
  id: string;
  productId: string;
  createdAt: string;
  product: {
    id: string;
    sku: string;
    name: string;
    slug: string;
    brand: string | null;
    imageUrl: string | null;
    priceCents: number;
    compareAtPriceCents: number | null;
    discountPercent: number | null;
    inStock: boolean;
    stockQuantity: number;
    isActive: boolean;
    ratingAverage: number;
    reviewCount: number;
    category: {
      id: string;
      name: string;
      slug: string;
    };
  };
}

export interface ApiWishlist {
  itemCount: number;
  items: ApiWishlistItem[];
}

export interface ApiWishlistResponse {
  wishlist: ApiWishlist;
}

export interface ApiAddWishlistItemRequest {
  productId: string;
}

// --- Addresses ---

export interface ApiAddress {
  id: string;
  label: string | null;
  recipientName: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string | null;
  postalCode: string;
  countryCode: string;
  phone: string | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApiAddressListResponse {
  items: ApiAddress[];
}

export interface ApiAddressResponse {
  address: ApiAddress;
}

export interface ApiCreateAddressRequest {
  label?: string | null;
  recipientName: string;
  line1: string;
  line2?: string | null;
  city: string;
  state?: string | null;
  postalCode: string;
  countryCode: string;
  phone?: string | null;
  isDefault?: boolean;
}

export type ApiUpdateAddressRequest = Partial<Omit<ApiCreateAddressRequest, "isDefault">>;

// --- Checkout & Orders ---

export type ApiOrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export type ApiPaymentStatus = "pending" | "paid" | "failed" | "refunded";
export type ApiDeliveryMethod = "standard" | "express";
export type ApiDemoPaymentMethod = "simulated_card" | "cod";

export interface ApiCheckoutValidateRequest {
  shippingAddressId: string;
  deliveryMethod?: ApiDeliveryMethod;
}

export interface ApiCheckoutSummary {
  currency: string;
  deliveryMethod: ApiDeliveryMethod;
  codEnabled: boolean;
  itemCount: number;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  shippingAssumption: string;
  shippingAddress: {
    id: string;
    recipientName: string;
    line1: string;
    line2: string | null;
    city: string;
    state: string | null;
    postalCode: string;
    countryCode: string;
    phone: string | null;
  };
  items: Array<{
    cartItemId: string;
    productId: string;
    sku: string;
    name: string;
    variantLabel: string | null;
    imageUrl: string | null;
    unitPriceCents: number;
    quantity: number;
    lineTotalCents: number;
  }>;
}

export interface ApiCheckoutValidateResponse {
  checkout: ApiCheckoutSummary;
}

export interface ApiCreateOrderRequest {
  shippingAddressId: string;
  deliveryMethod?: ApiDeliveryMethod;
  paymentMethod?: ApiDemoPaymentMethod;
  idempotencyKey?: string;
}

export interface ApiOrderAddressSnapshot {
  recipientName: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string | null;
  postalCode: string;
  countryCode: string;
  phone: string | null;
}

export interface ApiOrderItem {
  id: string;
  productId: string;
  sku: string | null;
  productName: string;
  variantLabel: string | null;
  imageUrl: string | null;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
}

export interface ApiOrder {
  id: string;
  orderNumber: string;
  status: ApiOrderStatus;
  paymentStatus: ApiPaymentStatus;
  paymentMethodLabel: string | null;
  deliveryMethod: ApiDeliveryMethod;
  trackingNote: string | null;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  currency: string;
  shippingAddressSnapshot: ApiOrderAddressSnapshot | null;
  items: ApiOrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface ApiOrderResponse {
  order: ApiOrder;
  idempotentReplay?: boolean;
}

export interface ApiOrderListResponse {
  items: ApiOrder[];
  pagination: ApiPagination;
}

export interface ApiOrderListQuery {
  page?: number;
  pageSize?: number;
  status?: ApiOrderStatus;
}

// --- Admin ---

export interface ApiAdminCategory extends ApiCategory {
  isActive: boolean;
  totalProductCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ApiAdminCategoryResponse {
  category: ApiAdminCategory;
}

export interface ApiAdminProduct extends ApiProduct {
  reorderThreshold: number;
  isActive: boolean;
  stockStatus: "in_stock" | "low_stock" | "out_of_stock";
  updatedAt: string;
}

export interface ApiAdminProductResponse {
  product: ApiAdminProduct;
}

export interface ApiAdminProductListResponse {
  items: ApiAdminProduct[];
  pagination: ApiPagination;
}

export interface ApiAdminProductListQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  categoryId?: string;
  isActive?: boolean;
  stockStatus?: "all" | "in_stock" | "low_stock" | "out_of_stock";
  sort?: "newest" | "name" | "price_asc" | "price_desc" | "stock";
}

export interface ApiAdminOrder extends ApiOrder {
  customer: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
  };
}

export interface ApiAdminOrderResponse {
  order: ApiAdminOrder;
}

export interface ApiAdminOrderListResponse {
  items: ApiAdminOrder[];
  pagination: ApiPagination;
}

export interface ApiAdminUpdateOrderStatusRequest {
  status: ApiOrderStatus;
  trackingNote?: string | null;
}
