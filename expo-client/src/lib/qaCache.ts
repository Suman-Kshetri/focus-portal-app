import type { InfiniteData, QueryClient, QueryKey } from '@tanstack/react-query';
import type { Answer, Page, Question } from '@/lib/qa';

type ListFilter = { sort: string; unanswered?: string; author?: string; limit?: number };

export const qaKeys = {
  lists: ['qa', 'list'] as const,
  list: (filter: ListFilter) => ['qa', 'list', filter] as const,
  detail: (id: string) => ['qa', 'detail', id] as const,
  answers: (id: string) => ['qa', 'answers', id] as const,
  myAnswers: ['qa', 'my-answers'] as const,
};

type Pages<T> = InfiniteData<Page<T>, string | null>;

/** All loaded pages as one list. A cursor can repeat a row, so keep the first copy. */
export function flatten<T extends { id: string }>(data?: Pages<T>): T[] {
  const byId = new Map<string, T>();
  data?.pages.forEach((p) => p.items.forEach((i) => byId.has(i.id) || byId.set(i.id, i)));
  return [...byId.values()];
}

/** Stops in-flight refetches from overwriting an edit. First loads are left alone. */
const hold = (client: QueryClient, queryKey: QueryKey) =>
  client.cancelQueries({ queryKey, predicate: (q) => q.state.data !== undefined });

/** Dashboard numbers come from Q&A data, so mark them out of date after a change. */
const staleDashboards = (client: QueryClient) =>
  void client.invalidateQueries({ queryKey: ['dashboard'] });

// Every edit below changes only data already cached, so a late reply
// can't put anything back after sign-out has cleared the cache.
function editLists(client: QueryClient, edit: (items: Question[]) => Question[]) {
  client.setQueriesData<Pages<Question>>(
    { queryKey: qaKeys.lists },
    (old) => old && { ...old, pages: old.pages.map((p) => ({ ...p, items: edit(p.items) })) },
  );
}

/** Refreshes one question's copies in the feeds, leaving its detail entry alone. */
export async function patchLists(client: QueryClient, question: Question) {
  await hold(client, qaKeys.lists);
  editLists(client, (items) => items.map((q) => (q.id === question.id ? question : q)));
}

export async function patchQuestion(client: QueryClient, id: string, patch: Partial<Question>) {
  await Promise.all([hold(client, qaKeys.lists), hold(client, qaKeys.detail(id))]);
  editLists(client, (items) => items.map((q) => (q.id === id ? { ...q, ...patch } : q)));
  client.setQueryData<Question>(qaKeys.detail(id), (old) => old && { ...old, ...patch });
  if ('acceptedAnswerId' in patch || 'answersCount' in patch) staleDashboards(client);
}

export async function patchAnswer(
  client: QueryClient,
  questionId: string,
  answerId: string,
  patch: Partial<Answer>,
) {
  await hold(client, qaKeys.answers(questionId));
  client.setQueryData<Pages<Answer>>(
    qaKeys.answers(questionId),
    (old) =>
      old && {
        ...old,
        pages: old.pages.map((p) => ({
          ...p,
          items: p.items.map((a) => (a.id === answerId ? { ...a, ...patch } : a)),
        })),
      },
  );
}

export async function addAnswer(client: QueryClient, questionId: string, answer: Answer) {
  await hold(client, qaKeys.answers(questionId));
  client.setQueryData<Pages<Answer>>(
    qaKeys.answers(questionId),
    (old) =>
      old && {
        ...old,
        pages: old.pages.map((p, i) => (i === 0 ? { ...p, items: [answer, ...p.items] } : p)),
      },
  );
  void client.invalidateQueries({ queryKey: qaKeys.myAnswers });
}

export async function addQuestion(client: QueryClient, question: Question) {
  await hold(client, qaKeys.lists);
  client
    .getQueryCache()
    .findAll({ queryKey: qaKeys.lists })
    .forEach(({ queryKey }) => {
      const filter = queryKey[2] as ListFilter;
      if (filter.sort !== 'newest') return;
      if (filter.author && filter.author !== question.author?.id) return;
      client.setQueryData<Pages<Question>>(
        queryKey,
        (old) =>
          old && {
            ...old,
            pages: old.pages.map((p, i) => (i === 0 ? { ...p, items: [question, ...p.items] } : p)),
          },
      );
    });
  void client.invalidateQueries({ queryKey: qaKeys.lists });
  staleDashboards(client);
}

export async function removeQuestionFromCache(client: QueryClient, id: string) {
  await hold(client, qaKeys.lists);
  editLists(client, (items) => items.filter((q) => q.id !== id));
  client.removeQueries({ queryKey: qaKeys.detail(id), type: 'inactive' });
  client.removeQueries({ queryKey: qaKeys.answers(id), type: 'inactive' });
  void client.invalidateQueries({ queryKey: qaKeys.myAnswers });
  staleDashboards(client);
}
