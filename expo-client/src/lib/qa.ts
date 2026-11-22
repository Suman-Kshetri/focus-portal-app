import {
  ApiError,
  SessionChangedError,
  getAccessToken,
  getCurrentAccountId,
  getSessionSnapshot,
  isSessionCurrent,
  refreshAccessToken,
} from '@/lib/session';

const BASE = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');

export const getViewerId = async (): Promise<string | null> => getCurrentAccountId();

export type Vote = -1 | 0 | 1;
export type Author = { id: string; username: string; fullName: string; avatar?: string } | null;
type Base = {
  id: string;
  body: string;
  author: Author;
  votesScore: number;
  upvotes?: number;
  downvotes?: number;
  myVote: Vote;
  createdAt: string;
};
export type VoteResult = { votesScore: number; myVote: Vote; upvotes?: number; downvotes?: number };
export type Question = Base & {
  title: string;
  tags: string[];
  images: string[];
  answersCount: number;
  acceptedAnswerId: string | null;
};
export type Answer = Base & { isAccepted: boolean };
export type MyAnswer = {
  id: string;
  body: string;
  votesScore: number;
  createdAt: string;
  updatedAt: string;
  question: { id: string; title: string } | null;
};
export type Page<T> = { items: T[]; nextCursor: string | null };

async function api<T>(path: string, method = 'GET', body?: object | FormData): Promise<T> {
  if (!BASE) throw new Error('Missing EXPO_PUBLIC_API_URL in .env');

  const snapshot = getSessionSnapshot();
  const ensureCurrent = () => {
    if (!isSessionCurrent(snapshot)) throw new SessionChangedError();
  };

  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;

  const send = async (token: string | null) => {
    const controller = new AbortController();
    // Image upload + Cloudinary can take longer than a JSON request.
    const timeoutMs = isForm ? 45_000 : 15_000;
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let res: Response;
    let text: string;
    try {
      res = await fetch(`${BASE}${path}`, {
        method,
        headers: {
          Accept: 'application/json',
          ...(isForm ? {} : { 'Content-Type': 'application/json' }),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: isForm ? (body as FormData) : body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
      text = await res.text();
    } catch (e) {
      const reason = e instanceof Error && e.message ? e.message : '';
      const message = controller.signal.aborted
        ? 'Request timed out. Try again with smaller images.'
        : __DEV__ && reason
          ? `Network error: ${reason}`
          : 'Network error — check your connection and try again.';
      if (__DEV__) console.warn('[qa] request failed:', path, e);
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
          ? 'Images are too large (max 1 MB per image, 4 images total).'
          : json?.message ?? (text ? `HTTP ${res.status}: ${text.slice(0, 120)}` : `HTTP ${res.status}`);
      const issues = Array.isArray(json?.errors) ? json.errors : [];
      const detail = issues
        .map((i: { path?: unknown; message?: unknown }) => {
          const p = typeof i?.path === 'string' && i.path ? `${i.path}: ` : '';
          const m = typeof i?.message === 'string' ? i.message : '';
          return `${p}${m}`.trim();
        })
        .filter(Boolean)
        .join('; ');
      throw new ApiError(res.status, detail ? `${message}: ${detail}` : message);
    }

    return (json && typeof json === 'object' && 'data' in json ? json.data : json) as T;
  };

  try {
    ensureCurrent();
    const token = await getAccessToken();
    ensureCurrent();
    return await send(token);
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 401) throw e;
    ensureCurrent();
    const token = await refreshAccessToken();
    if (!token) throw new ApiError(401, 'Session expired. Please sign in again.');
    ensureCurrent();
    return await send(token);
  }
}

const qs = (p: Record<string, string | undefined | null>) =>
  Object.entries(p)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}=${encodeURIComponent(v!)}`)
    .join('&');

export const qa = {
  list: (p: {
    sort?: string;
    unanswered?: string;
    cursor?: string | null;
    author?: string;
    feed?: 'following';
    sinceHours?: number;
    limit?: number;
  }) =>
    api<Page<Question>>(
      `/api/questions?${qs({ sort: 'newest', ...p, sinceHours: p.sinceHours?.toString(), limit: p.limit?.toString() })}`,
    ),
  myStats: () => api<{ asked: number; solved: number }>('/api/questions/my-stats'),
  myAnswers: (cursor?: string | null) =>
    api<Page<MyAnswer>>(`/api/answers/mine?${qs({ cursor, limit: '20' })}`),
  get: (id: string) => api<Question>(`/api/questions/${id}`),
  ask: (form: FormData) => api<Question>('/api/questions', 'POST', form),
  remove: (id: string) => api<null>(`/api/questions/${id}`, 'DELETE'),
  answers: (id: string, cursor?: string | null) =>
    api<Page<Answer>>(`/api/questions/${id}/answers?${qs({ cursor })}`),
  answer: (id: string, body: string) => api<Answer>(`/api/questions/${id}/answers`, 'POST', { body }),
  accept: (id: string, answerId: string | null) =>
    api(
      `/api/questions/${id}/accepted-answer`,
      answerId ? 'PUT' : 'DELETE',
      answerId ? { answerId } : undefined,
    ),
  vote: (kind: 'questions' | 'answers', id: string, value: Vote) =>
    api<VoteResult>(`/api/${kind}/${id}/vote`, value ? 'PUT' : 'DELETE', value ? { value } : undefined),
};

// Keeps the feed in step with changes made on other screens.
type Listener = (q: Question, isNew?: boolean) => void;
type RemoveListener = (id: string) => void;
const listeners = new Set<Listener>();
const removeListeners = new Set<RemoveListener>();
export const publish = (q: Question, isNew?: boolean) => listeners.forEach((l) => l(q, isNew));
export const subscribe = (l: Listener) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
export const publishRemoval = (id: string) => removeListeners.forEach((l) => l(id));
export const subscribeRemoval = (l: RemoveListener) => {
  removeListeners.add(l);
  return () => {
    removeListeners.delete(l);
  };
};
