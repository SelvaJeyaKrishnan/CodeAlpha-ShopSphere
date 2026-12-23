"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { DEFAULT_ACCOUNT_PREFERENCES } from "@/data/account";
import type { AccountPreferences } from "@/types/account";

const PREFS_KEY = "shopsphere_demo_preferences";
const ACCOUNT_CHANGE_EVENT = "shopsphere-account-change";

let cachedPrefsRaw: string | null | undefined = undefined;
let cachedPrefs: AccountPreferences = DEFAULT_ACCOUNT_PREFERENCES;

function subscribe(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === PREFS_KEY) {
      onStoreChange();
    }
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(ACCOUNT_CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(ACCOUNT_CHANGE_EVENT, onStoreChange);
  };
}

function getPrefsSnapshot(): AccountPreferences {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (raw === cachedPrefsRaw) return cachedPrefs;
    cachedPrefsRaw = raw;
    if (!raw) {
      cachedPrefs = DEFAULT_ACCOUNT_PREFERENCES;
      return cachedPrefs;
    }
    const parsed = JSON.parse(raw) as Partial<AccountPreferences>;
    cachedPrefs = { ...DEFAULT_ACCOUNT_PREFERENCES, ...parsed };
    return cachedPrefs;
  } catch {
    return DEFAULT_ACCOUNT_PREFERENCES;
  }
}

function notifyAccountChange(): void {
  window.dispatchEvent(new Event(ACCOUNT_CHANGE_EVENT));
}

interface AccountContextValue {
  /** Local browser-only notification preferences (no backend endpoint exists). */
  preferences: AccountPreferences;
  updatePreferences: (next: Partial<AccountPreferences>) => void;
}

const AccountContext = createContext<AccountContextValue | null>(null);

/**
 * Holds only local browser notification preferences.
 * Profile comes from AuthProvider; orders, addresses, cart, and wishlist
 * come directly from authenticated backend APIs.
 */
export function AccountProvider({ children }: { children: ReactNode }) {
  const preferences = useSyncExternalStore(
    subscribe,
    getPrefsSnapshot,
    () => DEFAULT_ACCOUNT_PREFERENCES,
  );

  const updatePreferences = useCallback((next: Partial<AccountPreferences>) => {
    const merged: AccountPreferences = { ...getPrefsSnapshot(), ...next };
    const serialized = JSON.stringify(merged);
    try {
      window.localStorage.setItem(PREFS_KEY, serialized);
      cachedPrefsRaw = serialized;
      cachedPrefs = merged;
      notifyAccountChange();
    } catch {
      // Ignore storage write errors.
    }
  }, []);

  const value = useMemo<AccountContextValue>(
    () => ({
      preferences,
      updatePreferences,
    }),
    [preferences, updatePreferences],
  );

  return (
    <AccountContext.Provider value={value}>{children}</AccountContext.Provider>
  );
}

export function useAccount(): AccountContextValue {
  const ctx = useContext(AccountContext);
  if (!ctx) {
    throw new Error("useAccount must be used within an AccountProvider.");
  }
  return ctx;
}
