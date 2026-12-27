import { ApiError, useApi } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import { useDashboardQuery } from '@/hooks/useDashboardQuery';
import { getViewerId, qa } from '@/lib/qa';
import { toList } from '@/lib/toList';

export type QuestionSummary = {
  _id?: string;
  id?: string;
  title?: string;
  body?: string;
  tags?: string[];
  answersCount?: number;
  votesScore?: number;
  acceptedAnswerId?: string | null;
  createdAt?: string;
  images?: string[];
  author?: {
    id: string;
    username: string;
    fullName: string;
    avatar?: string;
  } | null;
};

export type DashboardData = {
  unreadCount: number;
  myAsked: number;
  mySolved: number;
  filesCount: number;
  followedTodayQuestions: QuestionSummary[];
};

const FOLLOWED_TODAY_LIMIT = 10;
const DAY_MS = 24 * 60 * 60 * 1000;

// The deployed API may not have the newer dashboard endpoints/query params yet.
// Remember which ones are unsupported so refreshes go straight to the fallback.
const support = { stats: true, fileCount: true, followingFeed: true };
const isUnsupported = (e: unknown) =>
  e instanceof ApiError && (e.status === 400 || e.status === 404);

const isRecent = (iso?: string) => !!iso && Date.now() - new Date(iso).getTime() <= DAY_MS;
const isFailed = (r: PromiseSettledResult<unknown>): r is PromiseRejectedResult =>
  r.status === 'rejected';
const valueOf = (r: PromiseSettledResult<unknown>) => (r.status === 'fulfilled' ? r.value : null);

type CountResult = { count?: number; asked?: number; solved?: number } | number | null;

function toCount(res: CountResult): number {
  if (typeof res === 'number') return res;
  if (res && typeof res === 'object') {
    for (const key of ['count', 'unreadCount', 'unread', 'asked', 'solved']) {
      const value = (res as Record<string, unknown>)[key];
      if (typeof value === 'number') return value;
    }
  }
  return 0;
}

/** Works on servers without GET /api/questions/my-stats. */
async function loadMyStatsFallback(
  viewerId: string | null,
): Promise<{ asked: number; solved: number }> {
  if (!viewerId) return { asked: 0, solved: 0 };
  let cursor: string | null = null;
  let asked = 0;
  let solved = 0;
  for (let page = 0; page < 10; page++) {
    const data = await qa.list({ author: viewerId, limit: 50, cursor });
    asked += data.items.length;
    solved += data.items.filter((q) => !!q.acceptedAnswerId).length;
    if (!data.nextCursor) break;
    cursor = data.nextCursor;
  }
  return { asked, solved };
}

/** Works on servers without GET /api/files/count. */
async function loadFileCountFallback(api: ReturnType<typeof useApi>): Promise<number> {
  const foldersRes = await api<unknown>(ENDPOINTS.folders.allWithPaths);
  const folders = toList<{ id: string }>(foldersRes) ?? [];
  const targets = ['root', ...folders.slice(0, 30).map((f) => f.id)];
  let count = 0;
  for (let i = 0; i < targets.length; i += 8) {
    const pages = await Promise.allSettled(
      targets.slice(i, i + 8).map((folder) => api<unknown>(ENDPOINTS.files.inFolder(folder))),
    );
    for (const page of pages) {
      if (page.status === 'fulfilled') count += toCount(page.value as CountResult);
    }
  }
  return count;
}

type FollowedUser = { id: string; username: string };

/** Works on servers without feed=following / sinceHours query params. */
async function loadFollowedTodayFallback(followedIds: Set<string>): Promise<QuestionSummary[]> {
  const pages = await Promise.allSettled(
    [...followedIds].slice(0, 20).map((id) => qa.list({ author: id, limit: 50, sort: 'newest' })),
  );
  const recent = pages
    .filter(
      (p): p is PromiseFulfilledResult<Awaited<ReturnType<typeof qa.list>>> =>
        p.status === 'fulfilled',
    )
    .flatMap((p) => p.value.items)
    .filter((q) => isRecent(q.createdAt))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return recent.slice(0, FOLLOWED_TODAY_LIMIT);
}

export function useDashboard() {
  const api = useApi();

  return useDashboardQuery<DashboardData>(['dashboard', 'user'], async () => {
    const [meRes, viewerId, unreadRes, statsRes, filesRes, feedRes] = await Promise.allSettled([
      api<{ username: string }>(ENDPOINTS.users.me),
      getViewerId(),
      api<unknown>(ENDPOINTS.notifications.unreadCount),
      support.stats ? api<unknown>(ENDPOINTS.questions.myStats) : Promise.resolve(null),
      support.fileCount ? api<unknown>(ENDPOINTS.files.count) : Promise.resolve(null),
      support.followingFeed
        ? api<unknown>(
            `${ENDPOINTS.questions.root}?feed=following&sinceHours=24&limit=${FOLLOWED_TODAY_LIMIT}&sort=newest`,
          )
        : Promise.resolve(null),
    ]);

    const unreadCount =
      unreadRes.status === 'fulfilled' ? toCount(unreadRes.value as CountResult) : 0;

    let myAsked = 0;
    let mySolved = 0;
    if (statsRes.status === 'fulfilled' && statsRes.value !== null) {
      const stats = statsRes.value as { asked?: number; solved?: number };
      myAsked = stats.asked ?? 0;
      mySolved = stats.solved ?? 0;
    } else {
      if (isFailed(statsRes) && isUnsupported(statsRes.reason)) support.stats = false;
      const fallback = await loadMyStatsFallback(
        viewerId.status === 'fulfilled' ? viewerId.value : null,
      );
      myAsked = fallback.asked;
      mySolved = fallback.solved;
    }

    let filesCount = 0;
    if (filesRes.status === 'fulfilled' && filesRes.value !== null) {
      filesCount = toCount(filesRes.value as CountResult);
    } else {
      if (isFailed(filesRes) && isUnsupported(filesRes.reason)) support.fileCount = false;
      filesCount = await loadFileCountFallback(api);
    }

    const me = meRes.status === 'fulfilled' ? meRes.value : null;
    const following = me?.username
      ? await api<{ items: FollowedUser[]; nextCursor: string | null }>(
          `${ENDPOINTS.users.following(me.username)}?limit=50`,
        ).catch(() => null)
      : null;
    const followedUsers = following?.items ?? [];
    const followedIds = new Set(followedUsers.map((u) => u.id));
    const followingIncomplete = !!following?.nextCursor;

    const feedQuestions = toList<QuestionSummary>(valueOf(feedRes)) ?? [];
    // On an older server the unknown query params are ignored, returning all questions.
    const feedSupported =
      feedRes.status === 'fulfilled' &&
      feedRes.value !== null &&
      feedQuestions.every(
        (q) =>
          isRecent(q.createdAt) &&
          (followingIncomplete || !q.author || followedIds.has(q.author.id)),
      );

    let followedTodayQuestions: QuestionSummary[];
    if (feedSupported) {
      followedTodayQuestions = feedQuestions.slice(0, FOLLOWED_TODAY_LIMIT);
    } else {
      if (isFailed(feedRes) && isUnsupported(feedRes.reason)) support.followingFeed = false;
      followedTodayQuestions = await loadFollowedTodayFallback(followedIds);
    }

    return { unreadCount, myAsked, mySolved, filesCount, followedTodayQuestions };
  });
}
