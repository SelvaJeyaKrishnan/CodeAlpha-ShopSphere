"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, getApiErrorMessage } from "./api-client";

export interface AsyncRequestState<T> {
  data: T | null;
  error: string | null;
  isLoading: boolean;
  isError: boolean;
  errorCode: ApiError["code"] | null;
  execute: () => Promise<T | null>;
  retry: () => Promise<T | null>;
  reset: () => void;
}

/**
 * Reusable retryable async request helper with AbortSignal cancellation
 * and stale-response protection. Triggers requests explicitly via `execute()`
 * or `retry()` (no implicit state loops).
 */
export function useAsyncRequest<T>(
  requestFn: (signal: AbortSignal) => Promise<T>,
): AsyncRequestState<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<ApiError["code"] | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const requestRef = useRef(requestFn);
  const controllerRef = useRef<AbortController | null>(null);
  const sequenceRef = useRef(0);

  useEffect(() => {
    requestRef.current = requestFn;
  }, [requestFn]);

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
    };
  }, []);

  const execute = useCallback(async (): Promise<T | null> => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const seq = ++sequenceRef.current;

    setIsLoading(true);
    setError(null);
    setErrorCode(null);

    try {
      const result = await requestRef.current(controller.signal);
      if (seq === sequenceRef.current && !controller.signal.aborted) {
        setData(result);
        setIsLoading(false);
        return result;
      }
      return null;
    } catch (err) {
      if (err instanceof ApiError && err.code === "ABORTED") {
        return null;
      }
      if (seq === sequenceRef.current && !controller.signal.aborted) {
        setError(getApiErrorMessage(err));
        setErrorCode(err instanceof ApiError ? err.code : "UNKNOWN");
        setIsLoading(false);
      }
      return null;
    }
  }, []);

  const reset = useCallback(() => {
    controllerRef.current?.abort();
    sequenceRef.current += 1;
    setData(null);
    setError(null);
    setErrorCode(null);
    setIsLoading(false);
  }, []);

  return {
    data,
    error,
    isLoading,
    isError: error !== null,
    errorCode,
    execute,
    retry: execute,
    reset,
  };
}
