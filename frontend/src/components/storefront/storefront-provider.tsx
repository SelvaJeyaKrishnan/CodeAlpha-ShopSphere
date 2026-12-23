"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { ApiError, getApiErrorMessage } from "@/lib/api-client";
import { cartService } from "@/services/cart.service";
import { wishlistService } from "@/services/wishlist.service";
import type {
  ApiCart,
  ApiCartItem,
  ApiCartStockWarning,
  ApiWishlist,
  ApiWishlistItem,
} from "@/types/api";
import type { DemoOrderConfirmation } from "@/types/checkout";

const COUPON_STORAGE_KEY = "shopsphere_applied_coupon";
const DEMO_ORDER_STORAGE_KEY = "shopsphere_last_demo_order";
const STORE_CHANGE_EVENT = "shopsphere-store-change";
const FALLBACK_PRODUCT_IMAGE = "/images/prod_headphones.png";

export interface CartLineItem {
  key: string;
  productId: string;
  slug: string;
  name: string;
  category: string;
  imageUrl: string;
  imageAlt: string;
  unitPrice: number;
  originalPrice?: number;
  lineSubtotal: number;
  quantity: number;
  selectedColor?: string;
  selectedSize?: string;
  maxStock: number;
  isAvailable: boolean;
  stockWarning: ApiCartStockWarning;
}

export interface AddToCartInput {
  productId: string;
  slug: string;
  name: string;
  category: string;
  imageUrl: string;
  imageAlt: string;
  unitPrice: number;
  originalPrice?: number;
  quantity?: number;
  selectedColor?: string;
  selectedSize?: string;
  maxStock?: number;
}

export const DEMO_COUPONS = {
  SAVE10: { percent: 10, label: "10% off demo discount" },
  WELCOME15: { percent: 15, label: "15% off demo discount" },
} as const;

export const FREE_SHIPPING_THRESHOLD = 75;
export const DEMO_FLAT_SHIPPING = 9.95;

export type DemoCouponCode = keyof typeof DEMO_COUPONS;

let cachedCouponRaw: string | null = null;
let cachedCoupon: DemoCouponCode | null = null;
let cachedOrderRaw: string | null = null;
let cachedOrder: DemoOrderConfirmation | null = null;

export interface ToastMessage {
  id: number;
  text: string;
}

interface ScopedCartState {
  userId: string;
  cart: ApiCart | null;
  loaded: boolean;
  error: string | null;
}

interface ScopedWishlistState {
  userId: string;
  wishlist: ApiWishlist | null;
  loaded: boolean;
  error: string | null;
}

const EMPTY_CART_ITEMS: CartLineItem[] = [];
const EMPTY_WISHLIST_ITEMS: ApiWishlistItem[] = [];
const EMPTY_WISHLIST_IDS: string[] = [];

interface StorefrontContextValue {
  cartItems: CartLineItem[];
  cartCount: number;
  cartSubtotal: number;
  hasAvailabilityIssues: boolean;
  cartLoading: boolean;
  cartError: string | null;
  isMutatingCart: boolean;
  pendingCartKeys: string[];
  appliedCoupon: DemoCouponCode | null;
  lastDemoOrder: DemoOrderConfirmation | null;
  wishlistItems: ApiWishlistItem[];
  wishlistIds: string[];
  wishlistLoading: boolean;
  wishlistError: string | null;
  pendingWishlistIds: string[];
  toast: ToastMessage | null;
  addToCart: (item: AddToCartInput) => Promise<boolean>;
  updateCartItemQuantity: (key: string, quantity: number) => Promise<boolean>;
  removeCartItem: (key: string) => Promise<boolean>;
  clearCart: () => Promise<boolean>;
  retryCart: () => void;
  setAppliedCoupon: (code: DemoCouponCode | null) => void;
  saveDemoOrder: (order: DemoOrderConfirmation) => void;
  clearDemoOrder: () => void;
  toggleWishlist: (productId: string, productName: string) => Promise<boolean>;
  removeWishlistItem: (productId: string, productName?: string) => Promise<boolean>;
  clearWishlist: () => Promise<boolean>;
  retryWishlist: () => void;
  isWishlisted: (productId: string) => boolean;
  dismissToast: () => void;
}

const StorefrontContext = createContext<StorefrontContextValue | null>(null);

export function buildCartItemKey(
  slug: string,
  selectedColor?: string,
  selectedSize?: string,
): string {
  return `${slug}::${selectedColor ?? ""}::${selectedSize ?? ""}`;
}

function mapApiCartItem(item: ApiCartItem): CartLineItem {
  return {
    key: item.id,
    productId: item.productId,
    slug: item.product.slug,
    name: item.product.name,
    category: item.product.category.name,
    imageUrl: item.product.imageUrl ?? FALLBACK_PRODUCT_IMAGE,
    imageAlt: item.product.name,
    unitPrice: item.unitPriceCents / 100,
    originalPrice:
      item.product.compareAtPriceCents !== null
        ? item.product.compareAtPriceCents / 100
        : undefined,
    lineSubtotal: item.lineSubtotalCents / 100,
    quantity: item.quantity,
    selectedColor: item.selectedColor || undefined,
    selectedSize: item.selectedSize || undefined,
    maxStock: item.maxQuantity,
    isAvailable: item.isAvailable,
    stockWarning: item.stockWarning,
  };
}

function subscribeToStore(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  const handleStorage = (event: StorageEvent) => {
    if (
      event.key === null ||
      event.key === COUPON_STORAGE_KEY ||
      event.key === DEMO_ORDER_STORAGE_KEY
    ) {
      onStoreChange();
    }
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(STORE_CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(STORE_CHANGE_EVENT, onStoreChange);
  };
}

function getCouponSnapshot(): DemoCouponCode | null {
  try {
    const raw = window.localStorage.getItem(COUPON_STORAGE_KEY);
    if (raw === cachedCouponRaw) return cachedCoupon;
    cachedCouponRaw = raw;
    if (raw && raw in DEMO_COUPONS) {
      cachedCoupon = raw as DemoCouponCode;
      return cachedCoupon;
    }
    cachedCoupon = null;
    return null;
  } catch {
    return null;
  }
}

function getCouponServerSnapshot(): DemoCouponCode | null {
  return null;
}

function isValidDemoOrder(value: unknown): value is DemoOrderConfirmation {
  if (typeof value !== "object" || value === null) return false;
  const order = value as Record<string, unknown>;
  return (
    typeof order.orderRef === "string" &&
    typeof order.orderDateLabel === "string" &&
    typeof order.subtotal === "number" &&
    typeof order.total === "number" &&
    Array.isArray(order.items) &&
    order.items.length > 0 &&
    typeof order.shipping === "object" &&
    order.shipping !== null
  );
}

function getDemoOrderSnapshot(): DemoOrderConfirmation | null {
  try {
    const raw = window.localStorage.getItem(DEMO_ORDER_STORAGE_KEY);
    if (raw === cachedOrderRaw) return cachedOrder;
    cachedOrderRaw = raw;
    if (!raw) {
      cachedOrder = null;
      return null;
    }
    const parsed = JSON.parse(raw) as unknown;
    cachedOrder = isValidDemoOrder(parsed) ? parsed : null;
    return cachedOrder;
  } catch {
    return null;
  }
}

function getDemoOrderServerSnapshot(): DemoOrderConfirmation | null {
  return null;
}

export function StorefrontProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const activeUserId = isAuthenticated && user ? user.id : null;
  const activeUserIdRef = useRef<string | null>(activeUserId);

  useEffect(() => {
    activeUserIdRef.current = activeUserId;
  }, [activeUserId]);

  const appliedCoupon = useSyncExternalStore(
    subscribeToStore,
    getCouponSnapshot,
    getCouponServerSnapshot,
  );
  const lastDemoOrder = useSyncExternalStore(
    subscribeToStore,
    getDemoOrderSnapshot,
    getDemoOrderServerSnapshot,
  );

  const [cartState, setCartState] = useState<ScopedCartState | null>(null);
  const [wishlistState, setWishlistState] = useState<ScopedWishlistState | null>(null);
  const [cartReloadKey, setCartReloadKey] = useState(0);
  const [wishlistReloadKey, setWishlistReloadKey] = useState(0);
  const [pendingCartKeys, setPendingCartKeys] = useState<string[]>([]);
  const [pendingWishlistIds, setPendingWishlistIds] = useState<string[]>([]);
  const [isClearingCart, setIsClearingCart] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const inFlightCartRef = useRef<Set<string>>(new Set());
  const inFlightWishlistRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = useCallback((text: string) => {
    setToast({ id: Date.now(), text });
  }, []);

  // Load authenticated user's cart from Express + Neon PostgreSQL.
  // Never falls back to localStorage as source of truth.
  useEffect(() => {
    if (!activeUserId) return;

    const controller = new AbortController();
    const requestUserId = activeUserId;

    cartService
      .getCart(controller.signal)
      .then((response) => {
        if (controller.signal.aborted || activeUserIdRef.current !== requestUserId) {
          return;
        }
        setCartState({
          userId: requestUserId,
          cart: response.cart,
          loaded: true,
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (
          controller.signal.aborted ||
          activeUserIdRef.current !== requestUserId ||
          (err instanceof ApiError && err.code === "ABORTED")
        ) {
          return;
        }
        if (err instanceof ApiError && err.status === 401) {
          setCartState({
            userId: requestUserId,
            cart: null,
            loaded: true,
            error: null,
          });
          return;
        }
        setCartState({
          userId: requestUserId,
          cart: null,
          loaded: true,
          error: getApiErrorMessage(err, "Unable to load your shopping bag."),
        });
      });

    return () => {
      controller.abort();
    };
  }, [activeUserId, cartReloadKey]);

  // Load authenticated user's wishlist from Express + Neon PostgreSQL.
  useEffect(() => {
    if (!activeUserId) return;

    const controller = new AbortController();
    const requestUserId = activeUserId;

    wishlistService
      .getWishlist(controller.signal)
      .then((response) => {
        if (controller.signal.aborted || activeUserIdRef.current !== requestUserId) {
          return;
        }
        setWishlistState({
          userId: requestUserId,
          wishlist: response.wishlist,
          loaded: true,
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (
          controller.signal.aborted ||
          activeUserIdRef.current !== requestUserId ||
          (err instanceof ApiError && err.code === "ABORTED")
        ) {
          return;
        }
        if (err instanceof ApiError && err.status === 401) {
          setWishlistState({
            userId: requestUserId,
            wishlist: null,
            loaded: true,
            error: null,
          });
          return;
        }
        setWishlistState({
          userId: requestUserId,
          wishlist: null,
          loaded: true,
          error: getApiErrorMessage(err, "Unable to load your wishlist."),
        });
      });

    return () => {
      controller.abort();
    };
  }, [activeUserId, wishlistReloadKey]);

  // Scope derived views strictly to the currently authenticated user so account
  // switches or logout immediately drop previous-user items without flashing.
  const currentCart =
    activeUserId && cartState?.userId === activeUserId ? cartState.cart : null;
  const cartLoaded =
    activeUserId !== null &&
    cartState?.userId === activeUserId &&
    cartState.loaded;
  const cartLoading = isAuthLoading || (activeUserId !== null && !cartLoaded);
  const cartError =
    activeUserId && cartState?.userId === activeUserId ? cartState.error : null;

  const currentWishlist =
    activeUserId && wishlistState?.userId === activeUserId
      ? wishlistState.wishlist
      : null;
  const wishlistLoaded =
    activeUserId !== null &&
    wishlistState?.userId === activeUserId &&
    wishlistState.loaded;
  const wishlistLoading =
    isAuthLoading || (activeUserId !== null && !wishlistLoaded);
  const wishlistError =
    activeUserId && wishlistState?.userId === activeUserId
      ? wishlistState.error
      : null;

  const cartItems = useMemo<CartLineItem[]>(
    () => (currentCart ? currentCart.items.map(mapApiCartItem) : EMPTY_CART_ITEMS),
    [currentCart],
  );
  const cartCount = currentCart?.itemCount ?? 0;
  const cartSubtotal = currentCart ? currentCart.subtotalCents / 100 : 0;
  const hasAvailabilityIssues = currentCart?.hasAvailabilityIssues ?? false;

  const wishlistItems = useMemo<ApiWishlistItem[]>(
    () => currentWishlist?.items ?? EMPTY_WISHLIST_ITEMS,
    [currentWishlist],
  );
  const wishlistIds = useMemo<string[]>(
    () =>
      currentWishlist
        ? currentWishlist.items.map((item) => item.productId)
        : EMPTY_WISHLIST_IDS,
    [currentWishlist],
  );

  const trackCartPending = useCallback((key: string, active: boolean) => {
    if (active) {
      inFlightCartRef.current.add(key);
    } else {
      inFlightCartRef.current.delete(key);
    }
    setPendingCartKeys(Array.from(inFlightCartRef.current));
  }, []);

  const trackWishlistPending = useCallback((productId: string, active: boolean) => {
    if (active) {
      inFlightWishlistRef.current.add(productId);
    } else {
      inFlightWishlistRef.current.delete(productId);
    }
    setPendingWishlistIds(Array.from(inFlightWishlistRef.current));
  }, []);

  const retryCart = useCallback(() => {
    if (!activeUserId) return;
    setCartState((prev) =>
      prev && prev.userId === activeUserId
        ? { ...prev, loaded: false, error: null }
        : prev,
    );
    setCartReloadKey((k) => k + 1);
  }, [activeUserId]);

  const retryWishlist = useCallback(() => {
    if (!activeUserId) return;
    setWishlistState((prev) =>
      prev && prev.userId === activeUserId
        ? { ...prev, loaded: false, error: null }
        : prev,
    );
    setWishlistReloadKey((k) => k + 1);
  }, [activeUserId]);

  const addToCart = useCallback(
    async (input: AddToCartInput): Promise<boolean> => {
      const requestUserId = activeUserIdRef.current;
      if (!requestUserId) {
        showToast("Please sign in to save items to your bag.");
        return false;
      }

      const guardKey = `add::${input.productId}::${input.selectedColor ?? ""}::${input.selectedSize ?? ""}`;
      if (inFlightCartRef.current.has(guardKey)) {
        return false;
      }

      const requestedQty = Math.max(1, Math.floor(input.quantity ?? 1));
      trackCartPending(guardKey, true);

      try {
        const response = await cartService.addCartItem({
          productId: input.productId,
          quantity: requestedQty,
          selectedColor: input.selectedColor ?? "",
          selectedSize: input.selectedSize ?? "",
        });
        if (activeUserIdRef.current !== requestUserId) return false;
        setCartState({
          userId: requestUserId,
          cart: response.cart,
          loaded: true,
          error: null,
        });
        showToast(
          requestedQty > 1
            ? `Added ${requestedQty} × ${input.name} to your bag`
            : `Added ${input.name} to your bag`,
        );
        return true;
      } catch (err: unknown) {
        if (activeUserIdRef.current !== requestUserId) return false;
        showToast(
          getApiErrorMessage(err, "Unable to add this item to your bag."),
        );
        return false;
      } finally {
        trackCartPending(guardKey, false);
      }
    },
    [showToast, trackCartPending],
  );

  const updateCartItemQuantity = useCallback(
    async (key: string, quantity: number): Promise<boolean> => {
      const requestUserId = activeUserIdRef.current;
      if (!requestUserId) {
        showToast("Please sign in to update your bag.");
        return false;
      }
      if (inFlightCartRef.current.has(key)) return false;

      const safeQty = Math.max(1, Math.floor(quantity));
      trackCartPending(key, true);

      try {
        const response = await cartService.updateCartItem(key, {
          quantity: safeQty,
        });
        if (activeUserIdRef.current !== requestUserId) return false;
        setCartState({
          userId: requestUserId,
          cart: response.cart,
          loaded: true,
          error: null,
        });
        return true;
      } catch (err: unknown) {
        if (activeUserIdRef.current !== requestUserId) return false;
        showToast(
          getApiErrorMessage(err, "Unable to update item quantity."),
        );
        return false;
      } finally {
        trackCartPending(key, false);
      }
    },
    [showToast, trackCartPending],
  );

  const removeCartItem = useCallback(
    async (key: string): Promise<boolean> => {
      const requestUserId = activeUserIdRef.current;
      if (!requestUserId) {
        showToast("Please sign in to manage your bag.");
        return false;
      }
      if (inFlightCartRef.current.has(key)) return false;

      const targetName =
        cartState?.userId === requestUserId
          ? cartState.cart?.items.find((item) => item.id === key)?.product.name
          : undefined;

      trackCartPending(key, true);

      try {
        const response = await cartService.removeCartItem(key);
        if (activeUserIdRef.current !== requestUserId) return false;
        setCartState({
          userId: requestUserId,
          cart: response.cart,
          loaded: true,
          error: null,
        });
        showToast(
          targetName
            ? `Removed ${targetName} from your bag`
            : "Removed item from your bag",
        );
        return true;
      } catch (err: unknown) {
        if (activeUserIdRef.current !== requestUserId) return false;
        showToast(
          getApiErrorMessage(err, "Unable to remove item from your bag."),
        );
        return false;
      } finally {
        trackCartPending(key, false);
      }
    },
    [cartState, showToast, trackCartPending],
  );

  const clearCart = useCallback(async (): Promise<boolean> => {
    const requestUserId = activeUserIdRef.current;
    if (!requestUserId) {
      showToast("Please sign in to manage your bag.");
      return false;
    }
    if (isClearingCart) return false;

    setIsClearingCart(true);
    try {
      const response = await cartService.clearCart();
      if (activeUserIdRef.current !== requestUserId) return false;
      setCartState({
        userId: requestUserId,
        cart: response.cart,
        loaded: true,
        error: null,
      });
      showToast("Cleared your shopping bag");
      return true;
    } catch (err: unknown) {
      if (activeUserIdRef.current !== requestUserId) return false;
      showToast(getApiErrorMessage(err, "Unable to clear your shopping bag."));
      return false;
    } finally {
      setIsClearingCart(false);
    }
  }, [isClearingCart, showToast]);

  const setAppliedCoupon = useCallback((code: DemoCouponCode | null) => {
    try {
      if (code === null) {
        window.localStorage.removeItem(COUPON_STORAGE_KEY);
        cachedCouponRaw = null;
        cachedCoupon = null;
      } else {
        window.localStorage.setItem(COUPON_STORAGE_KEY, code);
        cachedCouponRaw = code;
        cachedCoupon = code;
      }
      window.dispatchEvent(new Event(STORE_CHANGE_EVENT));
    } catch {
      // Ignore storage write errors.
    }
  }, []);

  const saveDemoOrder = useCallback((order: DemoOrderConfirmation) => {
    const serialized = JSON.stringify(order);
    try {
      window.localStorage.setItem(DEMO_ORDER_STORAGE_KEY, serialized);
      cachedOrderRaw = serialized;
      cachedOrder = order;
      window.localStorage.removeItem(COUPON_STORAGE_KEY);
      cachedCouponRaw = null;
      cachedCoupon = null;
      window.dispatchEvent(new Event(STORE_CHANGE_EVENT));
    } catch {
      // Ignore storage write errors.
    }
  }, []);

  const clearDemoOrder = useCallback(() => {
    try {
      window.localStorage.removeItem(DEMO_ORDER_STORAGE_KEY);
      cachedOrderRaw = null;
      cachedOrder = null;
      window.dispatchEvent(new Event(STORE_CHANGE_EVENT));
    } catch {
      // Ignore storage write errors.
    }
  }, []);

  const toggleWishlist = useCallback(
    async (productId: string, productName: string): Promise<boolean> => {
      const requestUserId = activeUserIdRef.current;
      if (!requestUserId) {
        showToast("Please sign in to save items to your wishlist.");
        return false;
      }
      if (inFlightWishlistRef.current.has(productId)) return false;

      const exists =
        wishlistState?.userId === requestUserId &&
        Boolean(
          wishlistState.wishlist?.items.some(
            (item) => item.productId === productId,
          ),
        );

      trackWishlistPending(productId, true);

      try {
        const response = exists
          ? await wishlistService.removeWishlistItem(productId)
          : await wishlistService.addWishlistItem({ productId });

        if (activeUserIdRef.current !== requestUserId) return false;
        setWishlistState({
          userId: requestUserId,
          wishlist: response.wishlist,
          loaded: true,
          error: null,
        });
        showToast(
          exists
            ? `Removed ${productName} from wishlist`
            : `Saved ${productName} to wishlist`,
        );
        return true;
      } catch (err: unknown) {
        if (activeUserIdRef.current !== requestUserId) return false;
        // If backend reports conflict (already saved), refresh wishlist silently to stay synced.
        if (err instanceof ApiError && err.status === 409 && !exists) {
          setWishlistReloadKey((k) => k + 1);
          showToast(`${productName} is already in your wishlist`);
          return true;
        }
        showToast(
          getApiErrorMessage(err, "Unable to update your wishlist."),
        );
        return false;
      } finally {
        trackWishlistPending(productId, false);
      }
    },
    [showToast, trackWishlistPending, wishlistState],
  );

  const removeWishlistItem = useCallback(
    async (productId: string, productName?: string): Promise<boolean> => {
      const requestUserId = activeUserIdRef.current;
      if (!requestUserId) {
        showToast("Please sign in to manage your wishlist.");
        return false;
      }
      if (inFlightWishlistRef.current.has(productId)) return false;

      trackWishlistPending(productId, true);

      try {
        const response = await wishlistService.removeWishlistItem(productId);
        if (activeUserIdRef.current !== requestUserId) return false;
        setWishlistState({
          userId: requestUserId,
          wishlist: response.wishlist,
          loaded: true,
          error: null,
        });
        showToast(
          productName
            ? `Removed ${productName} from wishlist`
            : "Removed item from wishlist",
        );
        return true;
      } catch (err: unknown) {
        if (activeUserIdRef.current !== requestUserId) return false;
        showToast(
          getApiErrorMessage(err, "Unable to remove item from wishlist."),
        );
        return false;
      } finally {
        trackWishlistPending(productId, false);
      }
    },
    [showToast, trackWishlistPending],
  );

  const clearWishlist = useCallback(async (): Promise<boolean> => {
    const requestUserId = activeUserIdRef.current;
    if (!requestUserId) {
      showToast("Please sign in to manage your wishlist.");
      return false;
    }

    try {
      const response = await wishlistService.clearWishlist();
      if (activeUserIdRef.current !== requestUserId) return false;
      setWishlistState({
        userId: requestUserId,
        wishlist: response.wishlist,
        loaded: true,
        error: null,
      });
      showToast("Cleared your wishlist");
      return true;
    } catch (err: unknown) {
      if (activeUserIdRef.current !== requestUserId) return false;
      showToast(getApiErrorMessage(err, "Unable to clear your wishlist."));
      return false;
    }
  }, [showToast]);

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds],
  );

  const dismissToast = useCallback(() => setToast(null), []);

  const isMutatingCart = isClearingCart || pendingCartKeys.length > 0;

  const value = useMemo<StorefrontContextValue>(
    () => ({
      cartItems,
      cartCount,
      cartSubtotal,
      hasAvailabilityIssues,
      cartLoading,
      cartError,
      isMutatingCart,
      pendingCartKeys,
      appliedCoupon,
      lastDemoOrder,
      wishlistItems,
      wishlistIds,
      wishlistLoading,
      wishlistError,
      pendingWishlistIds,
      toast,
      addToCart,
      updateCartItemQuantity,
      removeCartItem,
      clearCart,
      retryCart,
      setAppliedCoupon,
      saveDemoOrder,
      clearDemoOrder,
      toggleWishlist,
      removeWishlistItem,
      clearWishlist,
      retryWishlist,
      isWishlisted,
      dismissToast,
    }),
    [
      addToCart,
      appliedCoupon,
      cartCount,
      cartError,
      cartItems,
      cartLoading,
      cartSubtotal,
      clearCart,
      clearDemoOrder,
      clearWishlist,
      dismissToast,
      hasAvailabilityIssues,
      isMutatingCart,
      isWishlisted,
      lastDemoOrder,
      pendingCartKeys,
      pendingWishlistIds,
      removeCartItem,
      removeWishlistItem,
      retryCart,
      retryWishlist,
      saveDemoOrder,
      setAppliedCoupon,
      toast,
      toggleWishlist,
      updateCartItemQuantity,
      wishlistError,
      wishlistIds,
      wishlistItems,
      wishlistLoading,
    ],
  );

  return (
    <StorefrontContext.Provider value={value}>
      {children}
    </StorefrontContext.Provider>
  );
}

export function useStorefront(): StorefrontContextValue {
  const ctx = useContext(StorefrontContext);
  if (!ctx) {
    throw new Error("useStorefront must be used within a StorefrontProvider.");
  }
  return ctx;
}
