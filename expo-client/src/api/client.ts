import { useCallback } from 'react';
import { useAuth } from '@clerk/expo';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

type Init = Omit<RequestInit, 'headers'> & { headers?: Record<string, string> };

/** fetch wrapper that attaches the Clerk session token to every request. */
export function useApi() {
  const { getToken } = useAuth();

  return useCallback(
    async <T>(path: string, init: Init = {}): Promise<T> => {
      if (!API_URL) throw new Error('Missing EXPO_PUBLIC_API_URL in .env');

      // Session tokens are short-lived, so ask Clerk for a fresh one on each call
      const token = await getToken();
      const res = await fetch(`${API_URL}${path}`, {
        ...init,
        headers: {
          'Content-Type': 'application/json',
          ...init.headers,
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new ApiError(res.status, body?.message ?? res.statusText);
      }
      if (res.status === 204) return undefined as T;
      const body = await res.json();
      return (body?.data ?? body) as T;
    },
    [getToken],
  );
}
