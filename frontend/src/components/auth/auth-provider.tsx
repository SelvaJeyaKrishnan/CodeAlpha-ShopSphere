"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ApiError, getApiErrorMessage } from "@/lib/api-client";
import { authService } from "@/services/auth.service";
import type {
  ApiLoginRequest,
  ApiRegisterRequest,
  ApiUser,
} from "@/types/api";

export interface LogoutResult {
  ok: boolean;
  error?: string;
}

interface AuthContextValue {
  user: ApiUser | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  error: string | null;
  login: (payload: ApiLoginRequest) => Promise<ApiUser>;
  register: (payload: ApiRegisterRequest) => Promise<ApiUser>;
  logout: () => Promise<LogoutResult>;
  refreshUser: () => Promise<ApiUser | null>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const restoreSession = useCallback(async (signal?: AbortSignal): Promise<ApiUser | null> => {
    try {
      const response = await authService.getCurrentUser(signal);
      if (!signal?.aborted) {
        setUser(response.user);
        setError(null);
      }
      return response.user;
    } catch (err) {
      if (err instanceof ApiError && err.code === "ABORTED") {
        return null;
      }
      if (!signal?.aborted) {
        setUser(null);
        // 401 on initial session restore simply means unauthenticated (not a UI error banner).
        if (err instanceof ApiError && err.status === 401) {
          setError(null);
        } else if (err instanceof ApiError && err.code === "NETWORK_ERROR") {
          setError(null);
        } else {
          setError(getApiErrorMessage(err));
        }
      }
      return null;
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    authService
      .getCurrentUser(controller.signal)
      .then((response) => {
        if (!controller.signal.aborted) {
          setUser(response.user);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (
          controller.signal.aborted ||
          (err instanceof ApiError && err.code === "ABORTED")
        ) {
          return;
        }
        setUser(null);
        if (err instanceof ApiError && (err.status === 401 || err.code === "NETWORK_ERROR")) {
          setError(null);
        } else {
          setError(getApiErrorMessage(err));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, []);

  const login = useCallback(async (payload: ApiLoginRequest): Promise<ApiUser> => {
    setError(null);
    const response = await authService.login(payload);
    setUser(response.user);
    setIsLoading(false);
    return response.user;
  }, []);

  const register = useCallback(async (payload: ApiRegisterRequest): Promise<ApiUser> => {
    setError(null);
    const response = await authService.register(payload);
    setUser(response.user);
    setIsLoading(false);
    return response.user;
  }, []);

  const logout = useCallback(async (): Promise<LogoutResult> => {
    try {
      await authService.logout();
      setUser(null);
      setError(null);
      return { ok: true };
    } catch (err) {
      const message = getApiErrorMessage(
        err,
        "Unable to sign out right now because the server could not be reached.",
      );
      setError(message);
      // Do not falsely claim the server-side refresh session was revoked on failure.
      return { ok: false, error: message };
    }
  }, []);

  const refreshUser = useCallback(async (): Promise<ApiUser | null> => {
    setIsLoading(true);
    return restoreSession();
  }, [restoreSession]);

  const clearError = useCallback(() => setError(null), []);

  const isAdmin =
    user?.role === "store_admin" || user?.role === "ops_manager";

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isAdmin,
      isLoading,
      error,
      login,
      register,
      logout,
      refreshUser,
      clearError,
    }),
    [clearError, error, isAdmin, isLoading, login, logout, refreshUser, register, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return ctx;
}
