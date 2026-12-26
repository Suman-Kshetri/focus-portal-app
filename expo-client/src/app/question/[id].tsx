import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { Post } from '@/components/qa/Post';
import {
  getViewerId,
  publish,
  publishRemoval,
  qa,
  subscribeRemoval,
  type Answer,
  type Question,
} from '@/lib/qa';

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
  const [question, setQuestion] = useState<Question | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [error, setError] = useState('');
  const paging = useRef(false);

  const load = async () => {
    if (!id || !isObjectId(id)) {
      setError('Question not found');
      return;
    }
    setError('');
    try {
      const [q, page, me] = await Promise.all([qa.get(id), qa.answers(id), getViewerId()]);
      setQuestion(q);
      setAnswers(page.items);
      setCursor(page.nextCursor);
      setViewerId(me);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  useEffect(() => {
    void load();
  }, [id]);
  useEffect(() => {
    if (question) publish(question);
  }, [question]);
  useEffect(() => subscribeRemoval((removedId) => {
    if (removedId === id) router.back();
  }), [id, router]);

  const more = async () => {
    if (!id || !cursor || paging.current) return;
    paging.current = true;
    try {
      const page = await qa.answers(id, cursor);
      setAnswers((old) => [...old, ...page.items.filter((n) => !old.some((o) => o.id === n.id))]);
      setCursor(page.nextCursor);
    } catch (e) {
      Alert.alert('Could not load more', (e as Error).message);
    } finally {
      paging.current = false;
    }
  };

  const reply = useCallback(
    async (text: string) => {
      if (!id) return false;
      try {
        const answer = await qa.answer(id, text);
        setAnswers((old) => [answer, ...old]);
        setQuestion((q) => q && { ...q, answersCount: q.answersCount + 1 });
        return true;
      } catch (e) {
        Alert.alert('Answer not posted', (e as Error).message);
        return false;
      }
    },
    [id],
  );

  const accept = useCallback(
    async (answerId: string, isAccepted: boolean) => {
      if (!id) return;
      const next = isAccepted ? null : answerId;
      try {
        await qa.accept(id, next);
        setQuestion((q) => q && { ...q, acceptedAnswerId: next });
      } catch (e) {
        Alert.alert('Could not update', (e as Error).message);
      }
    },
    [id],
  );

  const changeQuestion = useCallback(
    (_: string, p: Partial<Question>) => setQuestion((q) => q && { ...q, ...p }),
    [],
  );
  const changeAnswer = useCallback(
    (answerId: string, p: Partial<Answer>) =>
      setAnswers((old) => old.map((a) => (a.id === answerId ? { ...a, ...p } : a))),
    [],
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
            publishRemoval(id);
            router.back();
          } catch (e) {
            Alert.alert('Could not delete question', (e as Error).message);
          }
        },
      },
    ]);
  }, [id, router]);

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
            ListEmptyComponent={<Text style={s.note}>No answers yet. Be the first to reply.</Text>}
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
