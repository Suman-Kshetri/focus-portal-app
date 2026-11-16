import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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

  const [items, setItems] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const cursor = useRef<string | null>(null);
  const paging = useRef(false);
  const req = useRef(0);

  const load = useCallback(
    async (reset: boolean) => {
      if (!reset && (paging.current || !cursor.current)) return;
      const id = ++req.current;
      paging.current = true;
      setLoading(true);
      setError('');
      try {
        const path =
          type === 'followers' ? ENDPOINTS.users.followers(username) : ENDPOINTS.users.following(username);
        const qs = new URLSearchParams({ limit: '20' });
        const cur = reset ? null : cursor.current;
        if (cur) qs.set('cursor', cur);
        const page = await api<Page>(`${path}?${qs.toString()}`);
        if (id !== req.current) return;
        cursor.current = page.nextCursor;
        setItems((old) => (reset ? page.items : [...old, ...page.items.filter((n) => !old.some((o) => o.id === n.id))]));
      } catch (e) {
        if (id === req.current) setError((e as Error).message);
      } finally {
        if (id === req.current) {
          paging.current = false;
          setLoading(false);
        }
      }
    },
    [api, type, username],
  );

  useEffect(() => {
    cursor.current = null;
    setItems([]);
    void load(true);
  }, [load]);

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
        onEndReached={() => void load(false)}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          loading ? undefined : <Text style={s.note}>{error ? `${error}. Tap to retry.` : `No ${title.toLowerCase()} yet.`}</Text>
        }
        ListFooterComponent={loading ? <ActivityIndicator style={s.note} color={c.primary} /> : undefined}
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
                <Text style={s.name} numberOfLines={1}>{name}</Text>
                <Text style={s.handle} numberOfLines={1}>@{item.username}</Text>
                {!!item.bio && <Text style={s.bio} numberOfLines={1}>{item.bio}</Text>}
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
