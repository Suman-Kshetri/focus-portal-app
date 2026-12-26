import { useCallback, useRef, useState, useSyncExternalStore } from 'react';
import { useApi } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import {
  SessionChangedError,
  getSessionSnapshot,
  isSessionCurrent,
  type SessionSnapshot,
} from '@/lib/session';

export type NotificationType = 'follow' | 'answer' | 'comment' | 'vote' | 'accepted_answer';

export type AppNotification = {
  id: string;
  type: NotificationType;
  isRead: boolean;
  createdAt: string;
  from: {
    username?: string;
    fullName?: string;
    firstName?: string;
    lastName?: string;
    avatar?: string;
    profilePicture?: string;
  };
  question: { id: string; title: string } | null;
  answer: string | null;
  comment: string | null;
};

type Page = { items: AppNotification[]; nextCursor: string | null };

const PAGE_SIZE = 20;

/** Accepts both the raw ApiResponse envelope and an already unwrapped payload. */
function unwrap<T>(response: unknown): T {
  const envelope = response as { data?: T } | null;
  return envelope?.data ?? (response as T);
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong';
}

/* ---- Unread count: one value shared by the bell, the stat card and the list ---- */

let unread = 0;
let owner: SessionSnapshot | null = null;
let revision = 0; // bumps on every write, so a slow fetch cannot overwrite a newer value
const listeners = new Set<() => void>();

const readUnread = () => (owner !== null && isSessionCurrent(owner) ? unread : 0);

function writeUnread(next: number) {
  unread = Math.max(0, next);
  owner = getSessionSnapshot();
  revision += 1;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useUnreadCount() {
  const api = useApi();
  const count = useSyncExternalStore(subscribe, readUnread, readUnread);

  const refreshCount = useCallback(async () => {
    const startedAt = revision;
    const session = getSessionSnapshot();
    try {
      const result = unwrap<{ count: number }>(await api(ENDPOINTS.notifications.unreadCount));
      if (revision === startedAt && isSessionCurrent(session)) writeUnread(result.count);
    } catch {
      // The badge is non-critical: keep the last value and try again on next focus.
    }
  }, [api]);

  return { count, refreshCount };
}

/* ---- Notification list ---- */

export function useNotifications() {
  const api = useApi();
  const { refreshCount } = useUnreadCount();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const generation = useRef(0); // invalidates responses that a newer reload replaced
  const busyMore = useRef(false);

  const fetchPage = useCallback(
    async (after: string | null) => {
      const query = `?limit=${PAGE_SIZE}${after ? `&cursor=${after}` : ''}`;
      return unwrap<Page>(await api(`${ENDPOINTS.notifications.list}${query}`));
    },
    [api],
  );

  const reload = useCallback(
    async (mode: 'silent' | 'pull' = 'silent') => {
      const current = ++generation.current;
      if (mode === 'pull') setRefreshing(true);
      void refreshCount();
      try {
        const page = await fetchPage(null);
        if (current !== generation.current) return;
        setItems(page.items);
        setCursor(page.nextCursor);
        setError(null);
      } catch (e) {
        if (current !== generation.current || e instanceof SessionChangedError) return;
        setError(messageOf(e));
      } finally {
        if (current === generation.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [fetchPage, refreshCount],
  );

  const loadMore = useCallback(async () => {
    if (!cursor || busyMore.current) return;
    busyMore.current = true;
    setLoadingMore(true);
    const current = generation.current;
    try {
      const page = await fetchPage(cursor);
      if (current !== generation.current) return;
      setItems((previous) => {
        const seen = new Set(previous.map((item) => item.id));
        return [...previous, ...page.items.filter((item) => !seen.has(item.id))];
      });
      setCursor(page.nextCursor);
      setError(null);
    } catch (e) {
      if (current === generation.current && !(e instanceof SessionChangedError)) {
        setError(messageOf(e));
      }
    } finally {
      busyMore.current = false;
      setLoadingMore(false);
    }
  }, [cursor, fetchPage]);

  /** Runs after an optimistic update; reloads the server state if the request fails. */
  const commit = useCallback(
    async (path: string, method: 'PATCH' | 'DELETE') => {
      try {
        await api(path, { method });
        void refreshCount();
      } catch (e) {
        // DELETE answers 204 with no body; a client that insists on JSON reports that as an error.
        const status = (e as { status?: number }).status;
        if (status === 204) return void refreshCount();
        if (e instanceof SessionChangedError) return;
        await reload();
        setError(messageOf(e));
      }
    },
    [api, refreshCount, reload],
  );

  const markRead = useCallback(
    (target: AppNotification) => {
      if (target.isRead) return;
      setItems((previous) =>
        previous.map((item) => (item.id === target.id ? { ...item, isRead: true } : item)),
      );
      writeUnread(readUnread() - 1);
      void commit(ENDPOINTS.notifications.read(target.id), 'PATCH');
    },
    [commit],
  );

  const markAllRead = useCallback(() => {
    setItems((previous) => previous.map((item) => ({ ...item, isRead: true })));
    writeUnread(0);
    void commit(ENDPOINTS.notifications.readAll, 'PATCH');
  }, [commit]);

  const remove = useCallback(
    (target: AppNotification) => {
      setItems((previous) => previous.filter((item) => item.id !== target.id));
      if (!target.isRead) writeUnread(readUnread() - 1);
      void commit(ENDPOINTS.notifications.remove(target.id), 'DELETE');
    },
    [commit],
  );

  return {
    items,
    hasMore: cursor !== null,
    loading,
    refreshing,
    loadingMore,
    error,
    reload,
    loadMore,
    markRead,
    markAllRead,
    remove,
  };
}
