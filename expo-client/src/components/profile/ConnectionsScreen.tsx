import { useMemo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useInfiniteQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react-native';
import { useApi } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import { useTheme, type Theme } from '@/lib/qa-theme';

type UserRow = {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  profilePicture: string;
  bio: string;
};

type Page = { items: UserRow[]; nextCursor: string | null };

export function ConnectionsScreen({
  username,
  type,
}: {
  username: string;
  type: 'followers' | 'following';
}) {
  const api = useApi();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const c = useTheme();
  const s = useMemo(() => styles(c), [c]);

  const list = useInfiniteQuery({
    queryKey: ['users', username, type],
    queryFn: ({ pageParam }) => {
      const path =
        type === 'followers'
          ? ENDPOINTS.users.followers(username)
          : ENDPOINTS.users.following(username);
      const cursor = pageParam ? `&cursor=${encodeURIComponent(pageParam)}` : '';
      return api<Page>(`${path}?limit=20${cursor}`);
    },
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });
  // A cursor can repeat a row, so keep one copy of each.
  const items = useMemo(() => {
    const all = list.data?.pages.flatMap((p) => p.items) ?? [];
    return [...new Map(all.map((u) => [u.id, u])).values()];
  }, [list.data]);

  const loadMore = () => {
    if (list.hasNextPage && !list.isFetching) void list.fetchNextPage();
  };
  const retry = () => void (list.isFetchNextPageError ? list.fetchNextPage() : list.refetch());

  const title = type === 'followers' ? 'Followers' : 'Following';

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={s.nav}>
        <Pressable onPress={() => router.back()} style={s.backBtn} accessibilityLabel="Go back">
          <ArrowLeft size={22} color={c.text} />
        </Pressable>
        <View style={s.navCenter}>
          <Text style={s.navTitle}>{title}</Text>
          <Text style={s.navSub}>@{username}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        data={items}
        keyExtractor={(u) => u.id}
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          list.isFetching || list.error ? undefined : (
            <Text style={s.note}>{`No ${title.toLowerCase()} yet.`}</Text>
          )
        }
        ListFooterComponent={
          list.isFetching ? (
            <ActivityIndicator style={s.note} color={c.primary} />
          ) : list.error ? (
            <Text style={s.note} onPress={retry}>
              {list.error.message}. Tap to retry.
            </Text>
          ) : undefined
        }
        renderItem={({ item }) => {
          const name = [item.firstName, item.lastName].filter(Boolean).join(' ') || item.username;
          return (
            <Pressable
              style={s.row}
              onPress={() => router.push(`/user/${encodeURIComponent(item.username)}`)}
            >
              {item.profilePicture ? (
                <Image source={{ uri: item.profilePicture }} style={s.avatar} />
              ) : (
                <View style={[s.avatar, s.fallback]}>
                  <Text style={s.avatarText}>{name.charAt(0).toUpperCase()}</Text>
                </View>
              )}
              <View style={s.main}>
                <Text style={s.name} numberOfLines={1}>
                  {name}
                </Text>
                <Text style={s.handle} numberOfLines={1}>
                  @{item.username}
                </Text>
                {!!item.bio && (
                  <Text style={s.bio} numberOfLines={1}>
                    {item.bio}
                  </Text>
                )}
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = (c: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    nav: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: c.line,
    },
    backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    navCenter: { flex: 1, alignItems: 'center' },
    navTitle: { color: c.text, fontSize: 17, fontWeight: '700' },
    navSub: { color: c.dim, fontSize: 12, marginTop: 1 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: c.line,
    },
    avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: c.muted },
    fallback: { alignItems: 'center', justifyContent: 'center', backgroundColor: c.line },
    avatarText: { color: c.text, fontSize: 18, fontWeight: '700' },
    main: { flex: 1, minWidth: 0 },
    name: { color: c.text, fontSize: 16, fontWeight: '700' },
    handle: { color: c.dim, fontSize: 14, marginTop: 1 },
    bio: { color: c.text, fontSize: 13, marginTop: 3 },
    note: { color: c.dim, textAlign: 'center', padding: 24 },
  });
