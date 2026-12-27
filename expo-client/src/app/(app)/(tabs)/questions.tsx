import { useCallback, useEffect, useState, useMemo } from 'react';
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
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus } from 'lucide-react-native';
import { Post } from '@/components/qa/Post';
import { getViewerId, qa, type Question } from '@/lib/qa';
import { flatten, patchQuestion, qaKeys, removeQuestionFromCache } from '@/lib/qaCache';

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
  const [viewerId, setViewerId] = useState<string | null>(null);
  const client = useQueryClient();

  const { sort, unanswered } = TABS[tab];
  const queryKey = qaKeys.list({ sort, unanswered });
  const feed = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => qa.list({ sort, unanswered, cursor: pageParam }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });
  const items = useMemo(() => flatten(feed.data), [feed.data]);

  useEffect(() => {
    void getViewerId().then(setViewerId);
  }, []);

  // Pull to refresh starts again from page one, instead of refetching every loaded page.
  const refresh = () => {
    client.setQueryData<typeof feed.data>(
      queryKey,
      (old) => old && { pages: old.pages.slice(0, 1), pageParams: old.pageParams.slice(0, 1) },
    );
    void feed.refetch();
  };
  const loadMore = () => {
    if (feed.hasNextPage && !feed.isFetching) void feed.fetchNextPage();
  };
  const retry = () => void (feed.isFetchNextPageError ? feed.fetchNextPage() : feed.refetch());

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
          <RefreshControl refreshing={false} onRefresh={refresh} tintColor={c.primary} />
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          feed.isFetching || feed.error ? undefined : (
            <Text style={s.note}>No questions yet. Tap + to ask one.</Text>
          )
        }
        ListFooterComponent={
          feed.isFetching ? (
            <ActivityIndicator style={s.note} color={c.primary} />
          ) : feed.error ? (
            <Text style={s.note} onPress={retry}>
              {feed.error.message}. Tap to retry.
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
