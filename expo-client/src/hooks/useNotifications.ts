import { useCallback, useMemo, useState } from 'react';
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
import { useApi } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import { SessionChangedError } from '@/lib/session';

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

const listKey = ['notifications', 'list'] as const;
const unreadKey = ['notifications', 'unread'] as const;

type Pages = InfiniteData<Page, string | null>;

/* ---- Unread count: one cached value shared by the bell, the stat card and the list ---- */

export function useUnreadCount() {
  const api = useApi();
  // A failed fetch keeps the last value: the badge is non-critical.
  const { data, refetch } = useQuery({
    queryKey: unreadKey,
    queryFn: async () =>
      unwrap<{ count: number }>(await api(ENDPOINTS.notifications.unreadCount)).count,
  });
  const refreshCount = useCallback(async () => {
    await refetch();
  }, [refetch]);

  return { count: data ?? 0, refreshCount };
}

/* ---- Notification list ---- */

export function useNotifications() {
  const api = useApi();
  const client = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const list = useInfiniteQuery({
    queryKey: listKey,
    queryFn: async ({ pageParam }) => {
      const query = `?limit=${PAGE_SIZE}${pageParam ? `&cursor=${pageParam}` : ''}`;
      return unwrap<Page>(await api(`${ENDPOINTS.notifications.list}${query}`));
    },
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });
  const { refetch, fetchNextPage, hasNextPage, isFetching } = list;

  // A cursor can repeat a row, so keep one copy of each.
  const items = useMemo(() => {
    const all = list.data?.pages.flatMap((page) => page.items) ?? [];
    return [...new Map(all.map((item) => [item.id, item])).values()];
  }, [list.data]);

  const reload = useCallback(
    async (mode: 'silent' | 'pull' = 'silent') => {
      setActionError(null);
      if (mode === 'pull') setRefreshing(true);
      // Start again from page one instead of refetching every loaded page.
      client.setQueryData<Pages>(
        listKey,
        (old) => old && { pages: old.pages.slice(0, 1), pageParams: old.pageParams.slice(0, 1) },
      );
      await Promise.all([refetch(), client.refetchQueries({ queryKey: unreadKey })]);
      setRefreshing(false);
    },
    [client, refetch],
  );

  const loadMore = useCallback(async () => {
    if (hasNextPage && !isFetching) await fetchNextPage();
  }, [hasNextPage, isFetching, fetchNextPage]);

  // Edits change only data already cached, so nothing comes back after sign-out.
  const editItems = useCallback(
    (edit: (items: AppNotification[]) => AppNotification[]) =>
      client.setQueryData<Pages>(
        listKey,
        (old) => old && { ...old, pages: old.pages.map((p) => ({ ...p, items: edit(p.items) })) },
      ),
    [client],
  );
  const editUnread = useCallback(
    (edit: (count: number) => number) =>
      client.setQueryData<number>(unreadKey, (old) =>
        old === undefined ? old : Math.max(0, edit(old)),
      ),
    [client],
  );

  /** Applies the change on screen, then sends it. A failure reloads the server state. */
  const commit = useCallback(
    async (path: string, method: 'PATCH' | 'DELETE', apply: () => void) => {
      setActionError(null);
      // Stop older replies from undoing the change.
      await client.cancelQueries({
        queryKey: ['notifications'],
        predicate: (q) => q.state.data !== undefined,
      });
      apply();
      try {
        await api(path, { method });
      } catch (e) {
        if (e instanceof SessionChangedError) return;
        // DELETE answers 204 with no body; a client that insists on JSON reports that as an error.
        if ((e as { status?: number }).status !== 204) setActionError(messageOf(e));
      }
      await client.invalidateQueries({ queryKey: ['notifications'] });
    },
    [api, client],
  );

  const markRead = useCallback(
    (target: AppNotification) => {
      if (target.isRead) return;
      void commit(ENDPOINTS.notifications.read(target.id), 'PATCH', () => {
        editItems((all) => all.map((i) => (i.id === target.id ? { ...i, isRead: true } : i)));
        editUnread((n) => n - 1);
      });
    },
    [commit, editItems, editUnread],
  );

  const markAllRead = useCallback(() => {
    void commit(ENDPOINTS.notifications.readAll, 'PATCH', () => {
      editItems((all) => all.map((i) => ({ ...i, isRead: true })));
      editUnread(() => 0);
    });
  }, [commit, editItems, editUnread]);

  const remove = useCallback(
    (target: AppNotification) => {
      void commit(ENDPOINTS.notifications.remove(target.id), 'DELETE', () => {
        editItems((all) => all.filter((i) => i.id !== target.id));
        if (!target.isRead) editUnread((n) => n - 1);
      });
    },
    [commit, editItems, editUnread],
  );

  const failed = list.error && !(list.error instanceof SessionChangedError) ? list.error : null;

  return {
    items,
    hasMore: hasNextPage,
    loading: list.isPending,
    refreshing,
    loadingMore: list.isFetchingNextPage,
    error: actionError ?? (failed ? messageOf(failed) : null),
    reload,
    loadMore,
    markRead,
    markAllRead,
    remove,
  };
}
