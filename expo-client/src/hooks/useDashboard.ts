import { ApiError, useApi } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import { useAsyncData } from '@/hooks/useAsyncData';
import { toList } from '@/lib/toList';

export type QuestionSummary = {
  _id?: string;
  id?: string;
  title?: string;
  tags?: string[];
  answersCount?: number;
  votesScore?: number;
  acceptedAnswerId?: string | null;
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

  return useAsyncData<DashboardData>(async () => {
    const [questions, unread] = await Promise.allSettled([
      api<unknown>(ENDPOINTS.questions.root),
      api<unknown>(ENDPOINTS.notifications.unreadCount),
    ]);
    // Questions are the core of the screen; a failed unread count just shows 0.
    if (questions.status === 'rejected') throw questions.reason;

    const list = toList<QuestionSummary>(questions.value);
    if (!list) throw new ApiError(200, 'Unexpected response from the questions API');
    return {
      unreadCount: unread.status === 'fulfilled' ? toCount(unread.value) : 0,
      totalLoaded: list.length,
      unanswered: list.filter((q) => (q.answersCount ?? 0) === 0).length,
      solved: list.filter((q) => !!q.acceptedAnswerId).length,
      recentQuestions: list.slice(0, RECENT_LIMIT),
    };
  });
}
