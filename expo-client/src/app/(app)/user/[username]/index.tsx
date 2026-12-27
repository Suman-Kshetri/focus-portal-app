import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CalendarDays, MapPin } from 'lucide-react-native';
import { useApi } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import { Post } from '@/components/qa/Post';
import { getViewerId, qa, type Question } from '@/lib/qa';
import { useTheme, type Theme } from '@/lib/qa-theme';
import { flatten, patchQuestion, qaKeys } from '@/lib/qaCache';
import { meKey } from '@/hooks/useMe';

type UserProfile = {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  profilePicture: string;
  bannerImage: string;
  bio: string;
  location: string;
  followersCount: number;
  followingCount: number;
  createdAt: string;
};

const PAGE_SIZE = 20;

export default function UserProfileScreen() {
  const params = useLocalSearchParams<{ username?: string | string[] }>();
  const username = Array.isArray(params.username) ? params.username[0] : params.username;
  const api = useApi();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const c = useTheme();
  const s = useMemo(() => styles(c), [c]);

  const client = useQueryClient();
  // undefined until read, so your own profile never flashes a Follow button
  const [viewerId, setViewerId] = useState<string | null>();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    void getViewerId().then(setViewerId);
  }, []);

  const profileKey = ['users', username, 'profile'] as const;
  const followKey = ['users', username, 'follow'] as const;

  const user = useQuery({
    queryKey: profileKey,
    queryFn: () => api<UserProfile>(ENDPOINTS.users.profile(username!)),
    enabled: !!username,
  });
  const profile = user.data;
  const isMe = !!viewerId && !!profile && viewerId === profile.id;

  const status = useQuery({
    queryKey: followKey,
    queryFn: () => api<{ following: boolean }>(ENDPOINTS.users.follow(username!)),
    enabled: !!profile && !!viewerId && !isMe,
  });
  const following = status.data?.following ?? false;

  // Same key as My activity, so your own questions are shared with that screen.
  const listKey = qaKeys.list({ author: profile?.id, sort: 'newest', limit: PAGE_SIZE });
  const asked = useInfiniteQuery({
    queryKey: listKey,
    queryFn: ({ pageParam }) =>
      qa.list({ author: profile!.id, sort: 'newest', limit: PAGE_SIZE, cursor: pageParam }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    enabled: !!profile,
  });
  const items = useMemo(() => flatten(asked.data), [asked.data]);

  const follow = useMutation({
    mutationFn: (next: boolean) =>
      api(ENDPOINTS.users.follow(username!), { method: next ? 'POST' : 'DELETE' }),
    onMutate: async (next) => {
      await Promise.all([
        client.cancelQueries({ queryKey: profileKey }),
        client.cancelQueries({ queryKey: followKey }),
      ]);
      // Only edit cached data, so nothing comes back after sign-out.
      client.setQueryData<{ following: boolean }>(followKey, (old) => old && { following: next });
      client.setQueryData<UserProfile>(
        profileKey,
        (old) =>
          old && { ...old, followersCount: Math.max(0, old.followersCount + (next ? 1 : -1)) },
      );
    },
    onError: (e) => Alert.alert('Could not update follow', e.message),
    // Counts, lists and the followed feed all change, so fetch the server's version.
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ['users'] }),
        client.invalidateQueries({ queryKey: ['dashboard'] }),
        client.invalidateQueries({ queryKey: meKey }),
      ]),
  });
  const followBusy = follow.isPending || (status.isFetching && !status.data);
  const toggleFollow = () => {
    if (!followBusy) follow.mutate(!following);
  };

  const refresh = async () => {
    setRefreshing(true);
    // Start the questions again from page one.
    client.setQueryData<typeof asked.data>(
      listKey,
      (old) => old && { pages: old.pages.slice(0, 1), pageParams: old.pageParams.slice(0, 1) },
    );
    await Promise.all([
      user.refetch(),
      profile ? asked.refetch() : null,
      profile && !isMe ? status.refetch() : null,
    ]);
    setRefreshing(false);
  };
  const loadMore = () => {
    if (asked.hasNextPage && !asked.isFetching) void asked.fetchNextPage();
  };
  const retryList = () =>
    void (asked.isFetchNextPageError ? asked.fetchNextPage() : asked.refetch());

  const openQuestion = useCallback((id: string) => router.push(`/question/${id}`), [router]);
  const change = useCallback(
    (id: string, p: Partial<Question>) => void patchQuestion(client, id, p),
    [client],
  );
  const renderItem = useCallback(
    ({ item }: { item: Question }) => (
      <Post item={item} kind="questions" onPress={openQuestion} onChange={change} />
    ),
    [openQuestion, change],
  );

  const name = profile
    ? [profile.firstName, profile.lastName].filter(Boolean).join(' ') || profile.username
    : '';
  const joined = profile
    ? new Date(profile.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
    : '';
  const header = profile ? (
    <View>
      <View style={s.hero}>
        {profile.bannerImage ? (
          <Image source={{ uri: profile.bannerImage }} style={s.banner} />
        ) : (
          <View style={[s.banner, s.bannerFallback]} />
        )}
        <View style={s.heroBody}>
          <View style={s.topRow}>
            <View style={s.avatarWrap}>
              {profile.profilePicture ? (
                <Image source={{ uri: profile.profilePicture }} style={s.avatar} />
              ) : (
                <View style={[s.avatar, s.avatarFallback]}>
                  <Text style={s.avatarText}>{name.charAt(0).toUpperCase()}</Text>
                </View>
              )}
            </View>
            {!isMe && (
              <Pressable
                onPress={toggleFollow}
                disabled={followBusy}
                style={[s.followBtn, following ? s.followingBtn : s.followPrimaryBtn]}
              >
                <Text style={[s.followText, following ? s.followingText : s.followPrimaryText]}>
                  {following ? 'Following' : 'Follow'}
                </Text>
              </Pressable>
            )}
          </View>

          <Text style={s.name}>{name}</Text>
          <Text style={s.handle}>@{profile.username}</Text>
          {!!profile.bio && <Text style={s.bio}>{profile.bio}</Text>}

          <View style={s.metaRow}>
            {!!profile.location && (
              <View style={s.metaItem}>
                <MapPin size={14} color={c.dim} />
                <Text style={s.metaText}>{profile.location}</Text>
              </View>
            )}
            <View style={s.metaItem}>
              <CalendarDays size={14} color={c.dim} />
              <Text style={s.metaText}>Joined {joined}</Text>
            </View>
          </View>

          <View style={s.statsRow}>
            <Pressable
              onPress={() => router.push(`/user/${encodeURIComponent(profile.username)}/following`)}
              hitSlop={4}
            >
              <Text style={s.statText}>
                <Text style={s.statNum}>{profile.followingCount}</Text> Following
              </Text>
            </Pressable>
            <Pressable
              onPress={() => router.push(`/user/${encodeURIComponent(profile.username)}/followers`)}
              hitSlop={4}
            >
              <Text style={s.statText}>
                <Text style={s.statNum}>{profile.followersCount}</Text> Followers
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      <View style={s.sectionBar}>
        <Text style={s.sectionTitle}>Questions</Text>
      </View>
    </View>
  ) : null;

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={s.nav}>
        <Pressable onPress={() => router.back()} style={s.backBtn} accessibilityLabel="Go back">
          <ArrowLeft size={22} color={c.text} />
        </Pressable>
        <Text style={s.navTitle} numberOfLines={1}>
          {profile?.username ? `@${profile.username}` : 'Profile'}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      {!username ? (
        <Text style={s.note}>User not found</Text>
      ) : user.error && !profile ? (
        <Text style={s.note} onPress={() => void user.refetch()}>
          {user.error.message}. Tap to retry.
        </Text>
      ) : !profile || viewerId === undefined ? (
        <ActivityIndicator style={{ marginTop: 32 }} color={c.primary} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(q) => q.id}
          renderItem={renderItem}
          ListHeaderComponent={header ?? undefined}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void refresh()}
              tintColor={c.primary}
            />
          }
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={
            asked.isFetching || asked.error ? undefined : (
              <Text style={s.note}>No questions yet.</Text>
            )
          }
          ListFooterComponent={
            asked.isFetching ? (
              <ActivityIndicator style={s.note} color={c.primary} />
            ) : asked.error ? (
              <Text style={s.note} onPress={retryList}>
                {asked.error.message}. Tap to retry.
              </Text>
            ) : undefined
          }
        />
      )}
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
    navTitle: { color: c.text, fontSize: 17, fontWeight: '700', flex: 1, textAlign: 'center' },
    hero: { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.line },
    banner: { width: '100%', height: 140, backgroundColor: c.muted },
    bannerFallback: { backgroundColor: c.line },
    heroBody: { paddingHorizontal: 16, paddingBottom: 16 },
    topRow: {
      marginTop: -36,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-end',
    },
    avatarWrap: { borderRadius: 44, borderWidth: 4, borderColor: c.bg },
    avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: c.muted },
    avatarFallback: { alignItems: 'center', justifyContent: 'center', backgroundColor: c.line },
    avatarText: { color: c.text, fontSize: 30, fontWeight: '700' },
    followBtn: {
      minWidth: 110,
      paddingHorizontal: 20,
      paddingVertical: 10,
      borderRadius: 22,
      alignItems: 'center',
    },
    followPrimaryBtn: { backgroundColor: c.primary },
    followingBtn: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.line },
    followText: { fontWeight: '700', fontSize: 15 },
    followPrimaryText: { color: c.onPrimary },
    followingText: { color: c.text },
    name: { color: c.text, fontSize: 24, fontWeight: '800', marginTop: 10 },
    handle: { color: c.dim, fontSize: 15, marginTop: 2 },
    bio: { color: c.text, fontSize: 15, lineHeight: 21, marginTop: 10 },
    metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 10 },
    metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    metaText: { color: c.dim, fontSize: 14 },
    statsRow: { flexDirection: 'row', gap: 18, marginTop: 12 },
    statText: { color: c.dim, fontSize: 15 },
    statNum: { color: c.text, fontWeight: '700' },
    sectionBar: {
      paddingHorizontal: 16,
      paddingVertical: 14,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: c.line,
    },
    sectionTitle: { color: c.text, fontSize: 18, fontWeight: '700' },
    note: { color: c.dim, textAlign: 'center', padding: 24 },
  });
