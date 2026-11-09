import {
  ApiError,
  SessionChangedError,
  getAccessToken,
  getSessionSnapshot,
  isSessionCurrent,
  refreshAccessToken,
  request,
} from '@/lib/session';

export { ApiError };

type Init = Omit<RequestInit, 'headers' | 'signal'> & {
  headers?: Record<string, string>;
  /** Abort the request after this many ms (default 15s). */
  timeoutMs?: number;
};

async function api<T>(path: string, init: Init = {}): Promise<T> {
  const { timeoutMs, headers, ...rest } = init;
  // FormData (image uploads) must set its own multipart boundary
  const isForm = typeof FormData !== 'undefined' && rest.body instanceof FormData;
  const snapshot = getSessionSnapshot();
  const ensureCurrent = () => {
    if (!isSessionCurrent(snapshot)) throw new SessionChangedError();
  };

  const send = (token: string | null) =>
    request<T>(
      path,
      {
        ...rest,
        headers: {
          Accept: 'application/json',
          ...(isForm ? {} : { 'Content-Type': 'application/json' }),
          ...headers,
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      },
      timeoutMs,
    );

  try {
    ensureCurrent();
    const token = await getAccessToken();
    ensureCurrent();
    return await send(token);
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 401) throw e;
    ensureCurrent();
    // Access token expired: refresh once and retry
    const token = await refreshAccessToken();
    if (!token) throw e;
    ensureCurrent();
    return send(token);
  }
}

/** Same hook signature as before, so existing screens keep working. */
export const useApi = () => api;
