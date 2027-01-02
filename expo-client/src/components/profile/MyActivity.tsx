import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { Post } from '@/components/qa/Post';
import { qa, type Question } from '@/lib/qa';
import { flatten, patchQuestion, qaKeys, removeQuestionFromCache } from '@/lib/qaCache';
import { useTheme, type Theme } from '@/lib/qa-theme';

type Tab = 'questions' | 'answers';

const PAGE_SIZE = 20;

function ago(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 604800) return `${Math.floor(s / 86400)}d`;
  return new Date(iso).toLocaleDateString();
}

export function MyActivity({ userId }: { userId: string }) {
  const c = useTheme();
  const s = useMemo(() => styles(c), [c]);
  const router = useRouter();

  const [tab, setTab] = useState<Tab>('questions');
  const client = useQueryClient();

  const asked = useInfiniteQuery({
    queryKey: qaKeys.list({ author: userId, sort: 'newest', limit: PAGE_SIZE }),
    queryFn: ({ pageParam }) =>
      qa.list({ author: userId, sort: 'newest', limit: PAGE_SIZE, cursor: pageParam }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });
  const replied = useInfiniteQuery({
    queryKey: qaKeys.myAnswers,
    queryFn: ({ pageParam }) => qa.myAnswers(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });
  const questions = useMemo(() => flatten(asked.data), [asked.data]);
  const answers = useMemo(() => flatten(replied.data), [replied.data]);

  const open = useCallback((id: string) => router.push(`/question/${id}`), [router]);
  const change = useCallback(
    (id: string, p: Partial<Question>) => void patchQuestion(client, id, p),
    [client],
  );
  const remove = useCallback(
    (id: string) => {
      Alert.alert('Delete question?', 'This will also remove its answers and images.', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await qa.remove(id);
              await removeQuestionFromCache(client, id);
            } catch (e) {
              Alert.alert('Could not delete question', (e as Error).message);
            }
          },
        },
      ]);
    },
    [client],
  );

  const active = tab === 'questions' ? asked : replied;
  const loading = active.isFetching;
  const error = active.error?.message;
  const hasMore = active.hasNextPage;
  const loadMore = () => void active.fetchNextPage();
  const retry = () =>
    void (active.isFetchNextPageError ? active.fetchNextPage() : active.refetch());

  return (
    <View style={s.section}>
      <View style={s.header}>
        <Text style={s.title}>My activity</Text>
        <View style={s.tabs}>
          {(['questions', 'answers'] as const).map((t) => (
            <Pressable
              key={t}
              onPress={() => setTab(t)}
              style={[s.tab, tab === t && s.tabActive]}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === t }}
            >
              <Text style={[s.tabText, tab === t && s.tabTextActive]}>
                {t === 'questions'
                  ? `Questions (${questions.length})`
                  : `Answers (${answers.length})`}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {tab === 'questions' ? (
        questions.length === 0 && !asked.isFetching ? (
          <Text style={s.note}>
            {asked.error ? `${asked.error.message}. Tap Retry below.` : 'No questions yet.'}
          </Text>
        ) : (
          questions.map((q) => (
            <Post
              key={q.id}
              item={q}
              kind="questions"
              onPress={open}
              onChange={change}
              onDelete={remove}
            />
          ))
        )
      ) : answers.length === 0 && !replied.isFetching ? (
        <Text style={s.note}>
          {replied.error ? `${replied.error.message}. Tap Retry below.` : 'No answers yet.'}
        </Text>
      ) : (
        answers.map((a) => (
          <Pressable
            key={a.id}
            onPress={() => a.question && open(a.question.id)}
            disabled={!a.question}
            style={s.answerRow}
          >
            {!!a.question && (
              <Text style={s.questionTitle} numberOfLines={2}>
                {a.question.title}
              </Text>
            )}
            <Text style={s.answerBody} numberOfLines={5}>
              {a.body}
            </Text>
            <Text style={s.meta}>
              {a.votesScore} votes · {ago(a.createdAt)}
            </Text>
          </Pressable>
        ))
      )}

      {loading && <ActivityIndicator style={s.note} color={c.primary} />}
      {!!error && !loading && (
        <Pressable onPress={retry} style={s.retry}>
          <Text style={s.retryText}>{error}. Tap to retry.</Text>
        </Pressable>
      )}
      {!loading && !error && hasMore && (
        <Pressable onPress={loadMore} style={s.more}>
          <Text style={s.moreText}>Load more</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = (c: Theme) =>
  StyleSheet.create({
    section: {
      marginTop: 8,
      borderRadius: 20,
      overflow: 'hidden',
      backgroundColor: c.bg,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.line,
    },
    header: {
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: c.line,
      gap: 10,
    },
    title: { color: c.text, fontSize: 18, fontWeight: '700' },
    tabs: { flexDirection: 'row', gap: 8 },
    tab: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 20,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.line,
    },
    tabActive: { backgroundColor: c.primary, borderColor: c.primary },
    tabText: { color: c.dim, fontSize: 14, fontWeight: '600' },
    tabTextActive: { color: c.onPrimary },
    answerRow: {
      padding: 14,
      gap: 6,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: c.line,
    },
    questionTitle: { color: c.text, fontSize: 15, fontWeight: '700' },
    answerBody: { color: c.text, fontSize: 14, lineHeight: 20 },
    meta: { color: c.dim, fontSize: 12 },
    note: { color: c.dim, textAlign: 'center', padding: 24 },
    retry: { padding: 16, alignItems: 'center' },
    retryText: { color: c.accent, fontSize: 14 },
    more: {
      padding: 14,
      alignItems: 'center',
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: c.line,
    },
    moreText: { color: c.dim, fontSize: 14, fontWeight: '600' },
  });
