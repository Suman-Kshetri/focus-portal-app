import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, useApi } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';

export type QuestionSummary = {
  _id: string;
  title: string;
  tags?: string[];
  answersCount?: number;
  votesScore?: number;
  acceptedAnswer?: string | null;
  createdAt?: string;
};

export type DashboardData = {
  unreadCount: number;
  /** Counted over the latest page of questions only, not the whole database. */
  totalLoaded: number;
  unanswered: number;
  solved: number;
  recentQuestions: QuestionSummary[];
};

const RECENT_LIMIT = 5;

// TODO: replace with the exact response shape once confirmed.
function toList(res: unknown): QuestionSummary[] {
  if (Array.isArray(res)) return res as QuestionSummary[];
  if (res && typeof res === 'object') {
    const r = res as Record<string, unknown>;
    for (const key of ['items', 'questions', 'docs', 'results']) {
      if (Array.isArray(r[key])) return r[key] as QuestionSummary[];
    }
  }
  return [];
}

function toCount(res: unknown): number {
  if (typeof res === 'number') return res;
  if (res && typeof res === 'object') {
    const r = res as Record<string, unknown>;
    for (const key of ['count', 'unreadCount', 'unread']) {
      if (typeof r[key] === 'number') return r[key] as number;
    }
  }
  return 0;
}

export function useDashboard() {
  const api = useApi();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  const load = useCallback(
    async (mode: 'initial' | 'refresh') => {
      if (mode === 'initial') setLoading(true);
      else setRefreshing(true);
      setError(null);
      try {
        const [questions, unread] = await Promise.allSettled([
          api<unknown>(ENDPOINTS.questions.root),
          api<unknown>(ENDPOINTS.notifications.unreadCount),
        ]);
        // Questions are the core of the screen; a failed unread count just shows 0.
        if (questions.status === 'rejected') throw questions.reason;

        const list = toList(questions.value);
        const next: DashboardData = {
          unreadCount: unread.status === 'fulfilled' ? toCount(unread.value) : 0,
          totalLoaded: list.length,
          unanswered: list.filter((q) => (q.answersCount ?? 0) === 0).length,
          solved: list.filter((q) => !!q.acceptedAnswer).length,
          recentQuestions: list.slice(0, RECENT_LIMIT),
        };
        if (mounted.current) setData(next);
      } catch (e) {
        if (__DEV__) console.warn('[dashboard] failed:', e);
        if (mounted.current) {
          setError(e instanceof ApiError ? e.message : 'Could not load the dashboard.');
        }
      } finally {
        if (mounted.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [api],
  );

  useEffect(() => {
    mounted.current = true;
    void load('initial');
    return () => {
      mounted.current = false;
    };
  }, [load]);

  const refresh = useCallback(() => load('refresh'), [load]);
  const retry = useCallback(() => load('initial'), [load]);

  return { data, loading, refreshing, error, refresh, retry };
}
