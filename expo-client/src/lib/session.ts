import { ENDPOINTS } from '@/api/endpoints';
import { getStoredItem, removeStoredItem, setStoredItem } from '@/lib/storage';

const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');
const ACCESS_KEY = 'fp.accessToken';
const REFRESH_KEY = 'fp.refreshToken';

if (API_URL && !__DEV__ && !/^https:\/\//i.test(API_URL)) {
  throw new Error('EXPO_PUBLIC_API_URL must use HTTPS in production builds');
}

export type Tokens = { accessToken: string; refreshToken: string };
export type SessionSnapshot = { epoch: number };

export class ApiError extends Error {
  constructor(
    public status: number, // 0 = never got a response (timeout / network)
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export class SessionChangedError extends Error {
  constructor() {
    super('Your session changed while this action was in progress. Please try again.');
    this.name = 'SessionChangedError';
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
  } catch (e) {
    const reason = e instanceof Error && e.message ? e.message : '';
    const message = controller.signal.aborted
      ? 'Request timed out'
      : __DEV__ && reason
        ? `Network error: ${reason}`
        : 'Network error';
    if (__DEV__) console.warn('[request] failed:', path, e);
    throw new ApiError(0, message);
  } finally {
    clearTimeout(timer);
  }

  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    /* non-JSON body */
  }

  if (!res.ok) {
    const message =
      res.status === 413
        ? 'Upload is too large (max 4 MB per request).'
        : json?.message ?? (text ? `HTTP ${res.status}: ${text.slice(0, 120)}` : `HTTP ${res.status}`);
    const details = Array.isArray(json?.errors)
      ? json.errors
          .map((i: { path?: unknown; message?: unknown }) => {
            const path = typeof i?.path === 'string' && i.path ? `${i.path}: ` : '';
            const text = typeof i?.message === 'string' ? i.message : '';
            return `${path}${text}`.trim();
          })
          .filter(Boolean)
          .join('; ')
      : '';
    throw new ApiError(res.status, details ? `${message}: ${details}` : message);
  }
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

let sessionEpoch = 0;
let sessionEnding = false;
let refreshing: Promise<string | null> | null = null;
let refreshingEpoch: number | null = null;

export const getSessionSnapshot = (): SessionSnapshot => ({ epoch: sessionEpoch });
export const isSessionCurrent = (snapshot: SessionSnapshot) =>
  snapshot.epoch === sessionEpoch && !sessionEnding;
export const assertSessionCurrent = (snapshot: SessionSnapshot) => {
  if (!isSessionCurrent(snapshot)) throw new SessionChangedError();
};

/** Starts a new session generation, invalidating earlier work and refreshes. */
export function activateSession(): number {
  sessionEpoch += 1;
  sessionEnding = false;
  refreshing = null;
  refreshingEpoch = null;
  return sessionEpoch;
}

/** Marks sign-out in progress, blocking new refreshes and invalidating earlier work. */
export function endSession() {
  sessionEpoch += 1;
  sessionEnding = true;
  refreshing = null;
  refreshingEpoch = null;
}

let storageQueue: Promise<void> = Promise.resolve();

const withStorageLock = <T>(task: () => Promise<T>): Promise<T> => {
  const run = storageQueue.then(task, task);
  storageQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
};

const readStoredItem = async (key: string): Promise<string | null> => {
  await storageQueue;
  return getStoredItem(key);
};

export const getAccessToken = () => readStoredItem(ACCESS_KEY);
export const getRefreshToken = () => readStoredItem(REFRESH_KEY);

/** Saves tokens, aborting without writing if the expected session is no longer current. */
export async function saveTokens(
  { accessToken, refreshToken }: Tokens,
  expectedEpoch?: number,
): Promise<boolean> {
  return withStorageLock(async () => {
    if (expectedEpoch !== undefined && !isSessionCurrent({ epoch: expectedEpoch })) {
      return false;
    }
    await setStoredItem(REFRESH_KEY, refreshToken);
    await setStoredItem(ACCESS_KEY, accessToken);
    if (expectedEpoch !== undefined && !isSessionCurrent({ epoch: expectedEpoch })) {
      return false;
    }
    return true;
  });
}

export async function clearTokens(): Promise<void> {
  await withStorageLock(async () => {
    const results = await Promise.allSettled([
      removeStoredItem(ACCESS_KEY),
      removeStoredItem(REFRESH_KEY),
    ]);
    const failed = results.find(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    );
    if (failed) {
      throw failed.reason instanceof Error ? failed.reason : new Error('Could not clear saved tokens');
    }
  });
}

/**
 * Returns a new access token, or null if the session is over.
 * Concurrent callers share one request, because a refresh token works only once.
 */
export function refreshAccessToken(): Promise<string | null> {
  if (sessionEnding) return Promise.resolve(null);
  const epoch = sessionEpoch;
  if (refreshing && refreshingEpoch === epoch) return refreshing;

  const task = (async () => {
    const refreshToken = await getRefreshToken();
    if (epoch !== sessionEpoch || sessionEnding) return null;
    if (refreshToken) {
      try {
        const tokens = await postJson<Tokens>(ENDPOINTS.auth.refresh, { refreshToken });
        if (epoch !== sessionEpoch || sessionEnding) return null;
        const saved = await saveTokens(tokens, epoch);
        if (!saved || epoch !== sessionEpoch || sessionEnding) return null;
        return tokens.accessToken;
      } catch (e) {
        // Offline, rate limited or server error: keep the session and let the caller retry
        if (!(e instanceof ApiError) || e.status !== 401) throw e;
        if (epoch !== sessionEpoch || sessionEnding) return null;
      }
    }
    endSession();
    const expiredEpoch = sessionEpoch;
    try {
      await clearTokens();
    } catch (error) {
      if (__DEV__) console.warn('Failed to clear expired session tokens', error);
    }
    if (sessionEpoch === expiredEpoch && sessionEnding) onExpired();
    return null;
  })().finally(() => {
    if (refreshing === task) {
      refreshing = null;
      refreshingEpoch = null;
    }
  });

  refreshing = task;
  refreshingEpoch = epoch;
  return task;
}

const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function decodeBase64Url(value: string): string {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  let buffer = 0;
  let bits = 0;
  let result = '';
  for (const char of padded) {
    if (char === '=') break;
    const index = BASE64_ALPHABET.indexOf(char);
    if (index < 0) throw new Error('Invalid base64');
    buffer = (buffer << 6) | index;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      result += String.fromCharCode((buffer >> bits) & 0xff);
      buffer &= (1 << bits) - 1;
    }
  }
  return result;
}

export function accountIdFromAccessToken(token: string | null): string | null {
  if (!token) return null;
  const payload = token.split('.')[1];
  if (!payload) return null;
  try {
    const data = JSON.parse(decodeBase64Url(payload)) as { sub?: unknown };
    return typeof data.sub === 'string' ? data.sub : null;
  } catch {
    return null;
  }
}

export async function getCurrentAccountId(): Promise<string | null> {
  return accountIdFromAccessToken(await getAccessToken());
}
