import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { ArrowLeft, CalendarDays, MapPin } from 'lucide-react-native';
import { useApi } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import { Post } from '@/components/qa/Post';
import { getViewerId, qa, type Question } from '@/lib/qa';
import { useTheme, type Theme } from '@/lib/qa-theme';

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

export default function UserProfileScreen() {
  const params = useLocalSearchParams<{ username?: string | string[] }>();
  const username = Array.isArray(params.username) ? params.username[0] : params.username;
  const api = useApi();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const c = useTheme();
  const s = useMemo(() => styles(c), [c]);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [following, setFollowing] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [items, setItems] = useState<Question[]>([]);
  const [qLoading, setQLoading] = useState(false);
  const cursor = useRef<string | null>(null);
  const paging = useRef(false);
  const req = useRef(0);

  const loadQuestions = useCallback(
    async (authorId: string, reset: boolean) => {
      if (!reset && (paging.current || !cursor.current)) return;
      const id = ++req.current;
      paging.current = true;
      setQLoading(true);
      try {
        const page = await qa.list({ author: authorId, sort: 'newest', cursor: reset ? null : cursor.current, limit: 20 });
        if (id !== req.current) return;
        cursor.current = page.nextCursor;
        setItems((old) =>
          reset ? page.items : [...old, ...page.items.filter((n) => !old.some((o) => o.id === n.id))],
        );
      } catch (e) {
        if (id === req.current && reset) setError((e as Error).message);
      } finally {
        if (id === req.current) {
          paging.current = false;
          setQLoading(false);
        }
      }
    },
    [],
  );

  const load = useCallback(async (isRefresh = false) => {
    if (!username) {
      setError('User not found');
      setLoading(false);
      return;
    }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const [p, me] = await Promise.all([
        api<UserProfile>(ENDPOINTS.users.profile(username)),
        getViewerId(),
      ]);
      setProfile(p);
      setViewerId(me);
      if (me && me !== p.id) {
        const status = await api<{ following: boolean }>(ENDPOINTS.users.follow(username)).catch(() => ({ following: false }));
        setFollowing(status.following);
      } else {
        setFollowing(false);
      }
      cursor.current = null;
      await loadQuestions(p.id, true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [api, username, loadQuestions]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleFollow = async () => {
    if (!username || !profile || followBusy) return;
    const next = !following;
    setFollowBusy(true);
    setFollowing(next);
    setProfile((p) => p && { ...p, followersCount: Math.max(0, p.followersCount + (next ? 1 : -1)) });
    try {
      await api(ENDPOINTS.users.follow(username), { method: next ? 'POST' : 'DELETE' });
    } catch (e) {
      setFollowing(!next);
      setProfile((p) => p && { ...p, followersCount: Math.max(0, p.followersCount + (next ? -1 : 1)) });
      Alert.alert('Could not update follow', (e as Error).message);
    } finally {
      setFollowBusy(false);
    }
  };

  const openQuestion = useCallback((id: string) => router.push(`/question/${id}`), [router]);
  const change = useCallback(
    (id: string, p: Partial<Question>) =>
      setItems((old) => old.map((q) => (q.id === id ? { ...q, ...p } : q))),
    [],
  );
  const renderItem = useCallback(
    ({ item }: { item: Question }) => (
      <Post item={item} kind="questions" onPress={openQuestion} onChange={change} />
    ),
    [openQuestion, change],
  );

  const name = profile ? [profile.firstName, profile.lastName].filter(Boolean).join(' ') || profile.username : '';
  const joined = profile
    ? new Date(profile.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
    : '';
  const isMe = !!viewerId && !!profile && viewerId === profile.id;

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
            <Pressable onPress={() => router.push(`/user/${encodeURIComponent(profile.username)}/following`)} hitSlop={4}>
              <Text style={s.statText}><Text style={s.statNum}>{profile.followingCount}</Text> Following</Text>
            </Pressable>
            <Pressable onPress={() => router.push(`/user/${encodeURIComponent(profile.username)}/followers`)} hitSlop={4}>
              <Text style={s.statText}><Text style={s.statNum}>{profile.followersCount}</Text> Followers</Text>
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
        <Text style={s.navTitle} numberOfLines={1}>{profile?.username ? `@${profile.username}` : 'Profile'}</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 32 }} color={c.primary} />
      ) : error && !profile ? (
        <Text style={s.note} onPress={() => void load()}>{error}. Tap to retry.</Text>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(q) => q.id}
          renderItem={renderItem}
          ListHeaderComponent={header ?? undefined}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} tintColor={c.primary} />}
          onEndReached={() => profile && void loadQuestions(profile.id, false)}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={qLoading ? undefined : <Text style={s.note}>No questions yet.</Text>}
          ListFooterComponent={qLoading ? <ActivityIndicator style={s.note} color={c.primary} /> : undefined}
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
    topRow: { marginTop: -36, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
    avatarWrap: { borderRadius: 44, borderWidth: 4, borderColor: c.bg },
    avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: c.muted },
    avatarFallback: { alignItems: 'center', justifyContent: 'center', backgroundColor: c.line },
    avatarText: { color: c.text, fontSize: 30, fontWeight: '700' },
    followBtn: { minWidth: 110, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 22, alignItems: 'center' },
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
    sectionBar: { paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.line },
    sectionTitle: { color: c.text, fontSize: 18, fontWeight: '700' },
    note: { color: c.dim, textAlign: 'center', padding: 24 },
  });
