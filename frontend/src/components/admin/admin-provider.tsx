"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  INITIAL_ADMIN_CATEGORIES,
  INITIAL_ADMIN_CUSTOMERS,
  INITIAL_ADMIN_ORDERS,
  INITIAL_ADMIN_PRODUCTS,
  INITIAL_ADMIN_PROFILE,
  INITIAL_ADMIN_SETTINGS,
} from "@/data/admin";
import type {
  AdminCategory,
  AdminCustomer,
  AdminDeliveryStatus,
  AdminOrder,
  AdminProduct,
  AdminProfile,
  AdminStoreSettings,
} from "@/types/admin";

const PRODUCTS_KEY = "shopsphere_admin_products";
const CATEGORIES_KEY = "shopsphere_admin_categories";
const ORDERS_KEY = "shopsphere_admin_orders";
const SETTINGS_KEY = "shopsphere_admin_settings";
const PROFILE_KEY = "shopsphere_admin_profile";
const ADMIN_EVENT = "shopsphere-admin-change";

interface AdminToast {
  id: number;
  text: string;
}

let cachedProductsRaw: string | null | undefined;
let cachedProducts: AdminProduct[] = INITIAL_ADMIN_PRODUCTS;
let cachedCategoriesRaw: string | null | undefined;
let cachedCategories: AdminCategory[] = INITIAL_ADMIN_CATEGORIES;
let cachedOrdersRaw: string | null | undefined;
let cachedOrders: AdminOrder[] = INITIAL_ADMIN_ORDERS;
let cachedSettingsRaw: string | null | undefined;
let cachedSettings: AdminStoreSettings = INITIAL_ADMIN_SETTINGS;
let cachedProfileRaw: string | null | undefined;
let cachedProfile: AdminProfile = INITIAL_ADMIN_PROFILE;

function subscribe(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key.startsWith("shopsphere_admin_")) {
      onChange();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(ADMIN_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(ADMIN_EVENT, onChange);
  };
}

function emit(): void {
  window.dispatchEvent(new Event(ADMIN_EVENT));
}

function getProductsSnapshot(): AdminProduct[] {
  try {
    const raw = window.localStorage.getItem(PRODUCTS_KEY);
    if (raw === cachedProductsRaw) return cachedProducts;
    cachedProductsRaw = raw;
    if (raw === null) {
      cachedProducts = INITIAL_ADMIN_PRODUCTS;
      return cachedProducts;
    }
    const parsed = JSON.parse(raw) as unknown;
    cachedProducts = Array.isArray(parsed)
      ? (parsed as AdminProduct[])
      : INITIAL_ADMIN_PRODUCTS;
    return cachedProducts;
  } catch {
    return cachedProducts;
  }
}

function getCategoriesSnapshot(): AdminCategory[] {
  try {
    const raw = window.localStorage.getItem(CATEGORIES_KEY);
    if (raw === cachedCategoriesRaw) return cachedCategories;
    cachedCategoriesRaw = raw;
    if (raw === null) {
      cachedCategories = INITIAL_ADMIN_CATEGORIES;
      return cachedCategories;
    }
    const parsed = JSON.parse(raw) as unknown;
    cachedCategories = Array.isArray(parsed)
      ? (parsed as AdminCategory[])
      : INITIAL_ADMIN_CATEGORIES;
    return cachedCategories;
  } catch {
    return cachedCategories;
  }
}

function getOrdersSnapshot(): AdminOrder[] {
  try {
    const raw = window.localStorage.getItem(ORDERS_KEY);
    if (raw === cachedOrdersRaw) return cachedOrders;
    cachedOrdersRaw = raw;
    if (raw === null) {
      cachedOrders = INITIAL_ADMIN_ORDERS;
      return cachedOrders;
    }
    const parsed = JSON.parse(raw) as unknown;
    cachedOrders = Array.isArray(parsed)
      ? (parsed as AdminOrder[])
      : INITIAL_ADMIN_ORDERS;
    return cachedOrders;
  } catch {
    return cachedOrders;
  }
}

function getSettingsSnapshot(): AdminStoreSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw === cachedSettingsRaw) return cachedSettings;
    cachedSettingsRaw = raw;
    if (raw === null) {
      cachedSettings = INITIAL_ADMIN_SETTINGS;
      return cachedSettings;
    }
    const parsed = JSON.parse(raw) as Partial<AdminStoreSettings> | null;
    cachedSettings =
      parsed && typeof parsed === "object"
        ? { ...INITIAL_ADMIN_SETTINGS, ...parsed }
        : INITIAL_ADMIN_SETTINGS;
    return cachedSettings;
  } catch {
    return cachedSettings;
  }
}

function getProfileSnapshot(): AdminProfile {
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (raw === cachedProfileRaw) return cachedProfile;
    cachedProfileRaw = raw;
    if (raw === null) {
      cachedProfile = INITIAL_ADMIN_PROFILE;
      return cachedProfile;
    }
    const parsed = JSON.parse(raw) as Partial<AdminProfile> | null;
    cachedProfile =
      parsed && typeof parsed === "object"
        ? { ...INITIAL_ADMIN_PROFILE, ...parsed }
        : INITIAL_ADMIN_PROFILE;
    return cachedProfile;
  } catch {
    return cachedProfile;
  }
}

const getProductsServerSnapshot = (): AdminProduct[] => INITIAL_ADMIN_PRODUCTS;
const getCategoriesServerSnapshot = (): AdminCategory[] => INITIAL_ADMIN_CATEGORIES;
const getOrdersServerSnapshot = (): AdminOrder[] => INITIAL_ADMIN_ORDERS;
const getSettingsServerSnapshot = (): AdminStoreSettings => INITIAL_ADMIN_SETTINGS;
const getProfileServerSnapshot = (): AdminProfile => INITIAL_ADMIN_PROFILE;

interface AdminContextValue {
  products: AdminProduct[];
  categories: AdminCategory[];
  orders: AdminOrder[];
  customers: AdminCustomer[];
  settings: AdminStoreSettings;
  profile: AdminProfile;
  toast: AdminToast | null;
  dismissToast: () => void;
  showToast: (text: string) => void;
  addProduct: (input: Omit<AdminProduct, "id" | "updatedAt">) => AdminProduct;
  updateProduct: (id: string, next: Omit<AdminProduct, "id" | "updatedAt">) => void;
  deleteProduct: (id: string) => void;
  deleteProductsBulk: (ids: string[]) => void;
  adjustProductStock: (id: string, nextStock: number) => void;
  addCategory: (input: Omit<AdminCategory, "id" | "productCount">) => void;
  updateCategory: (id: string, next: Omit<AdminCategory, "id" | "productCount">) => void;
  deleteCategory: (id: string) => void;
  updateOrderStatus: (id: string, status: AdminDeliveryStatus) => void;
  updateSettings: (next: AdminStoreSettings) => void;
  updateProfile: (next: AdminProfile) => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const products = useSyncExternalStore(
    subscribe,
    getProductsSnapshot,
    getProductsServerSnapshot,
  );
  const categories = useSyncExternalStore(
    subscribe,
    getCategoriesSnapshot,
    getCategoriesServerSnapshot,
  );
  const orders = useSyncExternalStore(
    subscribe,
    getOrdersSnapshot,
    getOrdersServerSnapshot,
  );
  const settings = useSyncExternalStore(
    subscribe,
    getSettingsSnapshot,
    getSettingsServerSnapshot,
  );
  const profile = useSyncExternalStore(
    subscribe,
    getProfileSnapshot,
    getProfileServerSnapshot,
  );

  const [toast, setToast] = useState<AdminToast | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = useCallback((text: string) => {
    setToast({ id: Date.now(), text });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const saveProducts = useCallback((next: AdminProduct[]) => {
    const serialized = JSON.stringify(next);
    try {
      window.localStorage.setItem(PRODUCTS_KEY, serialized);
      cachedProductsRaw = serialized;
      cachedProducts = next;
      emit();
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const addProduct = useCallback(
    (input: Omit<AdminProduct, "id" | "updatedAt">): AdminProduct => {
      const created: AdminProduct = {
        ...input,
        id: `adm-prod-${Date.now()}`,
        updatedAt: new Date().toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
      };
      saveProducts([created, ...getProductsSnapshot()]);
      showToast(`Added "${created.name}" (demo)`);
      return created;
    },
    [saveProducts, showToast],
  );

  const updateProduct = useCallback(
    (id: string, next: Omit<AdminProduct, "id" | "updatedAt">) => {
      const updatedAt = new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
      saveProducts(
        getProductsSnapshot().map((item) =>
          item.id === id ? { ...next, id, updatedAt } : item,
        ),
      );
      showToast(`Updated "${next.name}" (demo)`);
    },
    [saveProducts, showToast],
  );

  const deleteProduct = useCallback(
    (id: string) => {
      const current = getProductsSnapshot();
      const target = current.find((item) => item.id === id);
      saveProducts(current.filter((item) => item.id !== id));
      if (target) showToast(`Deleted "${target.name}" (demo)`);
    },
    [saveProducts, showToast],
  );

  const deleteProductsBulk = useCallback(
    (ids: string[]) => {
      const idSet = new Set(ids);
      saveProducts(getProductsSnapshot().filter((item) => !idSet.has(item.id)));
      showToast(`Deleted ${ids.length} product(s) (demo)`);
    },
    [saveProducts, showToast],
  );

  const adjustProductStock = useCallback(
    (id: string, nextStock: number) => {
      const safe = Math.max(0, Math.floor(nextStock));
      const current = getProductsSnapshot();
      const target = current.find((item) => item.id === id);
      saveProducts(
        current.map((item) =>
          item.id === id ? { ...item, stock: safe } : item,
        ),
      );
      if (target) showToast(`Updated stock for "${target.name}" to ${safe}`);
    },
    [saveProducts, showToast],
  );

  const saveCategories = useCallback((next: AdminCategory[]) => {
    const serialized = JSON.stringify(next);
    try {
      window.localStorage.setItem(CATEGORIES_KEY, serialized);
      cachedCategoriesRaw = serialized;
      cachedCategories = next;
      emit();
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const addCategory = useCallback(
    (input: Omit<AdminCategory, "id" | "productCount">) => {
      const created: AdminCategory = {
        ...input,
        id: `cat-${Date.now()}`,
        productCount: 0,
      };
      saveCategories([...getCategoriesSnapshot(), created]);
      showToast(`Created category "${created.name}" (demo)`);
    },
    [saveCategories, showToast],
  );

  const updateCategory = useCallback(
    (id: string, next: Omit<AdminCategory, "id" | "productCount">) => {
      saveCategories(
        getCategoriesSnapshot().map((cat) =>
          cat.id === id ? { ...cat, ...next } : cat,
        ),
      );
      showToast(`Updated category "${next.name}" (demo)`);
    },
    [saveCategories, showToast],
  );

  const deleteCategory = useCallback(
    (id: string) => {
      const current = getCategoriesSnapshot();
      const target = current.find((cat) => cat.id === id);
      saveCategories(current.filter((cat) => cat.id !== id));
      if (target) showToast(`Deleted category "${target.name}" (demo)`);
    },
    [saveCategories, showToast],
  );

  const updateOrderStatus = useCallback(
    (id: string, status: AdminDeliveryStatus) => {
      const next = getOrdersSnapshot().map((order) =>
        order.id === id
          ? {
              ...order,
              deliveryStatus: status,
              trackingNote: `Status set to ${status} (demo update)`,
            }
          : order,
      );
      const serialized = JSON.stringify(next);
      try {
        window.localStorage.setItem(ORDERS_KEY, serialized);
        cachedOrdersRaw = serialized;
        cachedOrders = next;
        emit();
        showToast(`Order #${id} updated to ${status} (demo)`);
      } catch {
        // Ignore storage errors.
      }
    },
    [showToast],
  );

  const updateSettings = useCallback(
    (next: AdminStoreSettings) => {
      const serialized = JSON.stringify(next);
      try {
        window.localStorage.setItem(SETTINGS_KEY, serialized);
        cachedSettingsRaw = serialized;
        cachedSettings = next;
        emit();
        showToast("Store settings saved locally (demo)");
      } catch {
        // Ignore storage errors.
      }
    },
    [showToast],
  );

  const updateProfile = useCallback(
    (next: AdminProfile) => {
      const serialized = JSON.stringify(next);
      try {
        window.localStorage.setItem(PROFILE_KEY, serialized);
        cachedProfileRaw = serialized;
        cachedProfile = next;
        emit();
        showToast("Admin profile saved locally (demo)");
      } catch {
        // Ignore storage errors.
      }
    },
    [showToast],
  );

  const value = useMemo<AdminContextValue>(
    () => ({
      products,
      categories,
      orders,
      customers: INITIAL_ADMIN_CUSTOMERS,
      settings,
      profile,
      toast,
      dismissToast,
      showToast,
      addProduct,
      updateProduct,
      deleteProduct,
      deleteProductsBulk,
      adjustProductStock,
      addCategory,
      updateCategory,
      deleteCategory,
      updateOrderStatus,
      updateSettings,
      updateProfile,
    }),
    [
      addCategory,
      addProduct,
      adjustProductStock,
      categories,
      deleteCategory,
      deleteProduct,
      deleteProductsBulk,
      dismissToast,
      orders,
      products,
      profile,
      settings,
      showToast,
      toast,
      updateCategory,
      updateOrderStatus,
      updateProduct,
      updateProfile,
      updateSettings,
    ],
  );

  return (
    <AdminContext.Provider value={value}>{children}</AdminContext.Provider>
  );
}

export function useAdmin(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) {
    throw new Error("useAdmin must be used within an AdminProvider.");
  }
  return ctx;
}
