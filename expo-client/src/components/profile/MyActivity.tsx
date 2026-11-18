import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Post } from '@/components/qa/Post';
import {
  publishRemoval,
  qa,
  subscribe,
  subscribeRemoval,
  type MyAnswer,
  type Question,
} from '@/lib/qa';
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
  const [questions, setQuestions] = useState<Question[]>([]);
  const [qLoading, setQLoading] = useState(false);
  const [qError, setQError] = useState('');
  const [hasMoreQuestions, setHasMoreQuestions] = useState(false);

  const [answers, setAnswers] = useState<MyAnswer[]>([]);
  const [aLoading, setALoading] = useState(false);
  const [aError, setAError] = useState('');
  const [hasMoreAnswers, setHasMoreAnswers] = useState(false);

  const qCursor = useRef<string | null>(null);
  const aCursor = useRef<string | null>(null);
  const qBusy = useRef(false);
  const aBusy = useRef(false);

  const loadQuestions = useCallback(
    async (reset: boolean) => {
      if (!reset && (qBusy.current || !qCursor.current)) return;
      qBusy.current = true;
      setQLoading(true);
      setQError('');
      try {
        const page = await qa.list({
          author: userId,
          sort: 'newest',
          limit: PAGE_SIZE,
          cursor: reset ? null : qCursor.current,
        });
        qCursor.current = page.nextCursor;
        setHasMoreQuestions(!!page.nextCursor);
        setQuestions((old) =>
          reset
            ? page.items
            : [...old, ...page.items.filter((n) => !old.some((o) => o.id === n.id))],
        );
      } catch (e) {
        setQError((e as Error).message);
      } finally {
        qBusy.current = false;
        setQLoading(false);
      }
    },
    [userId],
  );

  const loadAnswers = useCallback(
    async (reset: boolean) => {
      if (!reset && (aBusy.current || !aCursor.current)) return;
      aBusy.current = true;
      setALoading(true);
      setAError('');
      try {
        const page = await qa.myAnswers(reset ? null : aCursor.current);
        aCursor.current = page.nextCursor;
        setHasMoreAnswers(!!page.nextCursor);
        setAnswers((old) =>
          reset
            ? page.items
            : [...old, ...page.items.filter((n) => !old.some((o) => o.id === n.id))],
        );
      } catch (e) {
        setAError((e as Error).message);
      } finally {
        aBusy.current = false;
        setALoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    qCursor.current = null;
    aCursor.current = null;
    void loadQuestions(true);
    void loadAnswers(true);
  }, [loadQuestions, loadAnswers]);

  useEffect(
    () =>
      subscribe((q, isNew) =>
        setQuestions((old) => {
          if (isNew) {
            return q.author?.id === userId && !old.some((o) => o.id === q.id) ? [q, ...old] : old;
          }
          return old.map((o) => (o.id === q.id ? q : o));
        }),
      ),
    [userId],
  );
  useEffect(
    () => subscribeRemoval((id) => setQuestions((old) => old.filter((q) => q.id !== id))),
    [],
  );

  const open = useCallback((id: string) => router.push(`/question/${id}`), [router]);
  const change = useCallback(
    (id: string, p: Partial<Question>) =>
      setQuestions((old) => old.map((q) => (q.id === id ? { ...q, ...p } : q))),
    [],
  );
  const remove = useCallback((id: string) => {
    Alert.alert('Delete question?', 'This will also remove its answers and images.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await qa.remove(id);
            setQuestions((old) => old.filter((q) => q.id !== id));
            publishRemoval(id);
          } catch (e) {
            Alert.alert('Could not delete question', (e as Error).message);
          }
        },
      },
    ]);
  }, []);

  const loading = tab === 'questions' ? qLoading : aLoading;
  const error = tab === 'questions' ? qError : aError;
  const hasMore = tab === 'questions' ? hasMoreQuestions : hasMoreAnswers;
  const loadMore = () => (tab === 'questions' ? loadQuestions(false) : loadAnswers(false));
  const retry = () => (tab === 'questions' ? loadQuestions(true) : loadAnswers(true));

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
                {t === 'questions' ? `Questions (${questions.length})` : `Answers (${answers.length})`}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {tab === 'questions' ? (
        questions.length === 0 && !qLoading ? (
          <Text style={s.note}>{qError ? `${qError}. Tap Retry below.` : 'No questions yet.'}</Text>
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
      ) : answers.length === 0 && !aLoading ? (
        <Text style={s.note}>{aError ? `${aError}. Tap Retry below.` : 'No answers yet.'}</Text>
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
            <Text style={s.meta}>{a.votesScore} votes · {ago(a.createdAt)}</Text>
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
    more: { padding: 14, alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.line },
    moreText: { color: c.dim, fontSize: 14, fontWeight: '600' },
  });
