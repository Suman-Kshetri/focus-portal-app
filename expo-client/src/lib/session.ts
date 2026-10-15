import * as SecureStore from 'expo-secure-store';
import { ENDPOINTS } from '@/api/endpoints';

const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');
const ACCESS_KEY = 'fp.accessToken';
const REFRESH_KEY = 'fp.refreshToken';

export type Tokens = { accessToken: string; refreshToken: string };

export class ApiError extends Error {
  constructor(
    public status: number, // 0 = never got a response (timeout / network)
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Fetch with a timeout, safe JSON parsing and `{ data }` unwrapping. */
export async function request<T>(path: string, init: RequestInit, timeoutMs = 15_000): Promise<T> {
  if (!API_URL) throw new Error('Missing EXPO_PUBLIC_API_URL in .env');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res: Response;
  let text: string;
  try {
    res = await fetch(`${API_URL}${path}`, { ...init, signal: controller.signal });
    text = await res.text();
  } catch {
    throw new ApiError(0, controller.signal.aborted ? 'Request timed out' : 'Network error');
  } finally {
    clearTimeout(timer);
  }

  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    /* non-JSON body */
  }

  if (!res.ok) throw new ApiError(res.status, json?.message ?? `HTTP ${res.status}`);
  return (json && typeof json === 'object' && 'data' in json ? json.data : json) as T;
}

export const postJson = <T>(path: string, body: unknown) =>
  request<T>(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

let onExpired: () => void = () => {};
export const setOnSessionExpired = (listener: () => void) => {
  onExpired = listener;
};

export const getAccessToken = () => SecureStore.getItemAsync(ACCESS_KEY);
export const getRefreshToken = () => SecureStore.getItemAsync(REFRESH_KEY);

export async function saveTokens({ accessToken, refreshToken }: Tokens) {
  await SecureStore.setItemAsync(REFRESH_KEY, refreshToken);
  await SecureStore.setItemAsync(ACCESS_KEY, accessToken);
}

/** Bumped on every clear, so a late refresh cannot restore a signed-out session. */
let sessionVersion = 0;

export async function clearTokens() {
  sessionVersion += 1;
  await SecureStore.deleteItemAsync(ACCESS_KEY);
  await SecureStore.deleteItemAsync(REFRESH_KEY);
}

let refreshing: Promise<string | null> | null = null;

/** Waits for any running refresh, ignoring its errors. */
export const settleRefresh = async () => {
  await refreshing?.catch(() => null);
};

/**
 * Returns a new access token, or null if the session is over.
 * Concurrent callers share one request, because a refresh token works only once.
 */
export function refreshAccessToken(): Promise<string | null> {
  refreshing ??= (async () => {
    const version = sessionVersion;
    const refreshToken = await getRefreshToken();
    if (refreshToken) {
      try {
        const tokens = await postJson<Tokens>(ENDPOINTS.auth.refresh, { refreshToken });
        if (version !== sessionVersion) return null; // signed out meanwhile
        await saveTokens(tokens);
        return tokens.accessToken;
      } catch (e) {
        // Offline, rate limited or server error: keep the session and let the caller retry
        if (!(e instanceof ApiError) || e.status !== 401) throw e;
      }
    }
    await clearTokens();
    onExpired();
    return null;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}
