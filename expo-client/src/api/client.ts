import { useCallback, useRef } from 'react';
import { useAuth } from '@clerk/expo';

const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');
const DEFAULT_TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  constructor(
    public status: number, // 0 = never got a response (timeout / network)
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type Init = Omit<RequestInit, 'headers' | 'signal'> & {
  headers?: Record<string, string>;
  /** Abort the request after this many ms (default 15s). */
  timeoutMs?: number;
};

/** fetch wrapper that attaches the Clerk session token, times out, and parses safely. */
export function useApi() {
  const { getToken } = useAuth();

  // Keep the latest getToken in a ref so `api` keeps a stable identity.
  // That stops effects that depend on `api` from re-running on every render.
  const getTokenRef = useRef(getToken);
  getTokenRef.current = getToken;

  return useCallback(async <T>(path: string, init: Init = {}): Promise<T> => {
    if (!API_URL) throw new Error('Missing EXPO_PUBLIC_API_URL in .env');

    const { timeoutMs = DEFAULT_TIMEOUT_MS, headers, body, ...rest } = init;

    // Session tokens are short-lived, so ask Clerk for a fresh one on each call
    const token = await getTokenRef.current();

    // FormData (image uploads) must set its own multipart boundary
    const isForm = typeof FormData !== 'undefined' && body instanceof FormData;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const url = `${API_URL}${path}`;

    let res: Response;
    try {
      res = await fetch(url, {
        ...rest,
        body,
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          ...(isForm ? {} : { 'Content-Type': 'application/json' }),
          ...headers,
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
    } catch (e) {
      if (__DEV__) console.warn('[api] request failed:', url, e);
      throw new ApiError(0, controller.signal.aborted ? 'Request timed out' : 'Network error');
    } finally {
      clearTimeout(timer);
    }

    // Read as text first so empty bodies (204, or an empty 200) never crash JSON parsing
    const text = await res.text();
    let json: any = null;
    if (text) {
      try {
        json = JSON.parse(text);
      } catch {
        /* non-JSON body */
      }
    }

    if (!res.ok) {
      throw new ApiError(res.status, json?.message ?? (res.statusText || `HTTP ${res.status}`));
    }
    return (json?.data ?? json) as T;
  }, []);
}
