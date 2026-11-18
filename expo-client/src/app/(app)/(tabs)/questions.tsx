import { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import { useTheme, type Theme } from '@/lib/qa-theme';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus } from 'lucide-react-native';
import { Post } from '@/components/qa/Post';
import { getViewerId, publishRemoval, qa, subscribe, subscribeRemoval, type Question } from '@/lib/qa';

const TABS = [
  { label: 'Newest', sort: 'newest' },
  { label: 'Top', sort: 'top' },
  { label: 'Unanswered', sort: 'newest', unanswered: 'true' },
];

export default function QuestionsScreen() {
  const c = useTheme();
  const s = useMemo(() => styles(c), [c]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState(0);
  const [items, setItems] = useState<Question[]>([]);
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const cursor = useRef<string | null>(null);
  const request = useRef(0);
  const busy = useRef(false);

  const load = useCallback(
    async (reset: boolean) => {
      if (!reset && (busy.current || !cursor.current)) return;
      const id = ++request.current; // ignore replies from an older tab
      busy.current = true;
      setLoading(true);
      setError('');
      try {
        const { sort, unanswered } = TABS[tab];
        const page = await qa.list({ sort, unanswered, cursor: reset ? null : cursor.current });
        if (id !== request.current) return;
        cursor.current = page.nextCursor;
        setItems((old) =>
          reset
            ? page.items
            : [...old, ...page.items.filter((n) => !old.some((o) => o.id === n.id))],
        );
      } catch (e) {
        if (id === request.current) setError((e as Error).message);
      } finally {
        if (id === request.current) {
          busy.current = false;
          setLoading(false);
        }
      }
    },
    [tab],
  );

  useEffect(() => {
    setItems([]);
    cursor.current = null;
    load(true);
  }, [load]);

  useEffect(() => {
    void getViewerId().then(setViewerId);
  }, []);

  useEffect(
    () =>
      subscribe((q, isNew) =>
        setItems((old) => (isNew ? [q, ...old] : old.map((o) => (o.id === q.id ? q : o)))),
      ),
    [],
  );

  useEffect(
    () => subscribeRemoval((removedId) => setItems((old) => old.filter((q) => q.id !== removedId))),
    [],
  );

  const open = useCallback((id: string) => router.push(`/question/${id}`), [router]);
  const change = useCallback(
    (id: string, p: Partial<Question>) =>
      setItems((old) => old.map((q) => (q.id === id ? { ...q, ...p } : q))),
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
            setItems((old) => old.filter((q) => q.id !== id));
            publishRemoval(id);
          } catch (e) {
            Alert.alert('Could not delete question', (e as Error).message);
          }
        },
      },
    ]);
  }, []);
  const renderItem = useCallback(
    ({ item }: { item: Question }) => (
      <Post
        item={item}
        kind="questions"
        onPress={open}
        onChange={change}
        onDelete={viewerId && item.author?.id === viewerId ? remove : undefined}
      />
    ),
    [open, change, remove, viewerId],
  );

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      <View style={s.tabs}>
        {TABS.map((t, i) => (
          <Pressable key={t.label} style={s.tab} onPress={() => setTab(i)}>
            <Text style={[s.label, i === tab && s.active]}>{t.label}</Text>
            {i === tab && <View style={s.underline} />}
          </Pressable>
        ))}
      </View>
      <FlatList
        data={items}
        keyExtractor={(q) => q.id}
        renderItem={renderItem}
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={() => load(true)} tintColor={c.primary} />
        }
        onEndReached={() => load(false)}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          loading || error ? undefined : (
            <Text style={s.note}>No questions yet. Tap + to ask one.</Text>
          )
        }
        ListFooterComponent={
          loading ? (
            <ActivityIndicator style={s.note} color={c.primary} />
          ) : error ? (
            <Text style={s.note} onPress={() => load(items.length === 0)}>
              {error}. Tap to retry.
            </Text>
          ) : undefined
        }
      />
      <Pressable
        style={s.fab}
        onPress={() => router.push('/question/ask')}
        accessibilityLabel="Ask a question"
      >
        <Plus color={c.onPrimary} size={28} />
      </Pressable>
    </View>
  );
}

const styles = (c: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    tabs: {
      flexDirection: 'row',
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: c.line,
    },
    tab: { flex: 1, alignItems: 'center', paddingTop: 14 },
    label: { color: c.dim, fontWeight: '600', paddingBottom: 10 },
    active: { color: c.text },
    underline: { height: 4, width: 56, borderRadius: 2, backgroundColor: c.primary },
    note: { color: c.dim, textAlign: 'center', padding: 24 },
    fab: {
      position: 'absolute',
      right: 16,
      bottom: 16,
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: c.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
