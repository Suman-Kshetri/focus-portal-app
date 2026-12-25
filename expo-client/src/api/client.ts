import { ApiError, getAccessToken, refreshAccessToken, request } from '@/lib/session';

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
    return await send(await getAccessToken());
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 401) throw e;
    // Access token expired: refresh once and retry
    const token = await refreshAccessToken();
    if (!token) throw e;
    return send(token);
  }
}

/** Same hook signature as before, so existing screens keep working. */
export const useApi = () => api;
