import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTheme, type Theme } from '@/lib/qa-theme';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Trash2 } from 'lucide-react-native';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { Post } from '@/components/qa/Post';
import { getViewerId, qa, type Answer, type Question } from '@/lib/qa';
import {
  addAnswer,
  flatten,
  patchAnswer,
  patchLists,
  patchQuestion,
  qaKeys,
  removeQuestionFromCache,
} from '@/lib/qaCache';
import { ApiError } from '@/lib/session';
import AskScreen from '@/components/qa/ask';

const isObjectId = (value: string) => /^[a-f\d]{24}$/i.test(value);

export default function QuestionScreen() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  // Static ask route can be missed on some reloads; don't treat it as a question id.
  if (id === 'ask') return <AskScreen />;

  return <QuestionDetail id={id} />;
}

function QuestionDetail({ id }: { id?: string }) {
  const c = useTheme();
  const s = useMemo(() => styles(c), [c]);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [viewerId, setViewerId] = useState<string | null>(null);
  const client = useQueryClient();
  const valid = !!id && isObjectId(id);

  const detail = useQuery({
    queryKey: qaKeys.detail(id ?? ''),
    queryFn: async () => {
      const fresh = await qa.get(id!);
      // The feeds should show the counts this screen just fetched.
      await patchLists(client, fresh);
      return fresh;
    },
    enabled: valid,
  });
  const thread = useInfiniteQuery({
    queryKey: qaKeys.answers(id ?? ''),
    queryFn: ({ pageParam }) => qa.answers(id!, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    enabled: valid,
  });
  // A deleted question may still be cached; don't keep showing it.
  const gone = detail.error instanceof ApiError && detail.error.status === 404;
  const question = gone ? undefined : detail.data;
  const answers = useMemo(() => flatten(thread.data), [thread.data]);
  const error = valid ? detail.error?.message : 'Question not found';

  useEffect(() => {
    void getViewerId().then(setViewerId);
  }, []);

  const more = () => {
    if (thread.hasNextPage && !thread.isFetching) void thread.fetchNextPage();
  };
  const load = () => {
    if (!valid) return;
    void detail.refetch();
    void thread.refetch();
  };

  const reply = useCallback(
    async (text: string) => {
      if (!id) return false;
      try {
        const answer = await qa.answer(id, text);
        await addAnswer(client, id, answer);
        const current = client.getQueryData<Question>(qaKeys.detail(id));
        if (current) {
          await patchQuestion(client, id, { answersCount: current.answersCount + 1 });
        }
        return true;
      } catch (e) {
        Alert.alert('Answer not posted', (e as Error).message);
        return false;
      }
    },
    [client, id],
  );

  const accept = useCallback(
    async (answerId: string, isAccepted: boolean) => {
      if (!id) return;
      const next = isAccepted ? null : answerId;
      try {
        await qa.accept(id, next);
        await patchQuestion(client, id, { acceptedAnswerId: next });
      } catch (e) {
        Alert.alert('Could not update', (e as Error).message);
      }
    },
    [client, id],
  );

  const changeQuestion = useCallback(
    (questionId: string, p: Partial<Question>) => void patchQuestion(client, questionId, p),
    [client],
  );
  const changeAnswer = useCallback(
    (answerId: string, p: Partial<Answer>) => {
      if (id) void patchAnswer(client, id, answerId, p);
    },
    [client, id],
  );

  const removeQuestion = useCallback(() => {
    if (!id) return;
    Alert.alert('Delete question?', 'This will also remove its answers and images.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await qa.remove(id);
            await removeQuestionFromCache(client, id);
            router.back();
          } catch (e) {
            Alert.alert('Could not delete question', (e as Error).message);
          }
        },
      },
    ]);
  }, [client, id, router]);

  const accepted = question?.acceptedAnswerId;
  const ordered = useMemo(
    () => [...answers].sort((a, b) => Number(b.id === accepted) - Number(a.id === accepted)),
    [answers, accepted],
  );
  const mine = !!viewerId && question?.author?.id === viewerId;

  return (
    <KeyboardAvoidingView
      style={s.screen}
      behavior="padding"
      keyboardVerticalOffset={insets.top + 56}
    >
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Question',
          headerStyle: { backgroundColor: c.bg },
          headerTintColor: c.text,
          ...(mine
            ? {
                headerRight: () => (
                  <Pressable
                    onPress={removeQuestion}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Delete question"
                  >
                    <Trash2 size={20} color={c.dim} />
                  </Pressable>
                ),
              }
            : {}),
        }}
      />
      {!question ? (
        error ? (
          <Text style={s.note} onPress={load}>
            {error}. Tap to retry.
          </Text>
        ) : (
          <ActivityIndicator style={s.note} color={c.primary} />
        )
      ) : (
        <>
          <FlatList
            data={ordered}
            keyExtractor={(a) => a.id}
            ListHeaderComponent={
              <Post item={question} kind="questions" full onChange={changeQuestion} />
            }
            ListEmptyComponent={
              thread.isPending ? (
                <ActivityIndicator style={s.note} color={c.primary} />
              ) : thread.error ? (
                <Text style={s.note} onPress={load}>
                  {thread.error.message}. Tap to retry.
                </Text>
              ) : (
                <Text style={s.note}>No answers yet. Be the first to reply.</Text>
              )
            }
            renderItem={({ item }) => (
              <Post
                item={item}
                kind="answers"
                accepted={item.id === accepted}
                onAccept={mine ? accept : undefined}
                onChange={changeAnswer}
              />
            )}
            onEndReached={more}
          />
          <ReplyBar onSend={reply} />
        </>
      )}
    </KeyboardAvoidingView>
  );
}

// Owns the draft, so typing doesn't re-render the thread.
function ReplyBar({ onSend }: { onSend: (text: string) => Promise<boolean> }) {
  const c = useTheme();
  const s = useMemo(() => styles(c), [c]);
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const canSend = text.trim().length >= 5 && !sending;

  const send = async () => {
    setSending(true);
    if (await onSend(text.trim())) setText('');
    setSending(false);
  };

  return (
    <View style={[s.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <TextInput
        style={s.input}
        value={text}
        onChangeText={setText}
        placeholder="Write your answer"
        placeholderTextColor={c.dim}
        multiline
        maxLength={5000}
      />
      <Pressable style={[s.button, !canSend && s.off]} disabled={!canSend} onPress={send}>
        <Text style={s.buttonText}>Reply</Text>
      </Pressable>
    </View>
  );
}

const styles = (c: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    note: { color: c.dim, textAlign: 'center', padding: 24 },
    bar: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: 10,
      padding: 10,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: c.line,
    },
    input: { flex: 1, color: c.text, fontSize: 16, maxHeight: 120, padding: 8 },
    button: {
      backgroundColor: c.primary,
      borderRadius: 20,
      paddingHorizontal: 18,
      paddingVertical: 9,
    },
    off: { opacity: 0.5 },
    buttonText: { color: c.onPrimary, fontWeight: '700' },
  });
