import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Redirect, Stack } from 'expo-router';
import { useAuth } from '@clerk/expo';
import { ApiError, useApi } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useThemeColors } from '@/lib/theme';

type SyncState = 'syncing' | 'ready' | 'error';

// Free hosts can cold-start for 30-60s, so give the first sync more time
const SYNC_TIMEOUT_MS = 45_000;

function describe(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 0) return `${e.message}. Check your connection and the server address.`;
    if (e.status === 401 || e.status === 403)
      return 'The server rejected your login (auth mismatch).';
    if (e.status === 404) return 'Sync endpoint not found on the server.';
    if (e.status >= 500) return 'The server had an error. Please try again shortly.';
    return e.message;
  }
  return e instanceof Error ? e.message : 'Something went wrong.';
}

export default function AppLayout() {
  const { isLoaded, isSignedIn, userId, signOut } = useAuth();
  const api = useApi();
  const colors = useThemeColors();
  const [state, setState] = useState<SyncState>('syncing');
  const [errorMsg, setErrorMsg] = useState('');
  const syncedFor = useRef<string | null>(null);

  const sync = useCallback(async () => {
    setState('syncing');
    setErrorMsg('');
    try {
      await api(ENDPOINTS.users.sync, { method: 'POST', timeoutMs: SYNC_TIMEOUT_MS });
      setState('ready');
    } catch (e) {
      if (__DEV__) console.warn('[users/sync] failed:', e);
      setErrorMsg(describe(e));
      setState('error');
    }
  }, [api]);

  // Sync once per signed-in user (also correct if a different account signs in)
  useEffect(() => {
    if (!isLoaded || !userId || syncedFor.current === userId) return;
    syncedFor.current = userId;
    void sync();
  }, [isLoaded, userId, sync]);

  if (!isLoaded) return null;
  if (!isSignedIn) return <Redirect href="/welcome" />;

  if (state === 'syncing') {
    return (
      <View className="flex-1 items-center justify-center gap-3">
        <ActivityIndicator size="large" color={colors.primary} />
        <Text variant="muted" className="text-[13px]">
          Setting up your account…
        </Text>
      </View>
    );
  }

  if (state === 'error') {
    return (
      <View className="flex-1 items-center justify-center gap-4 px-8">
        <Text variant="muted" className="text-center">
          Couldn't reach the server.
        </Text>
        {!!errorMsg && <Text className="text-center text-[13px] text-destructive">{errorMsg}</Text>}
        <View className="w-full gap-3">
          <Button size="lg" onPress={sync}>
            <Text>Retry</Text>
          </Button>
          <Button size="lg" variant="outline" onPress={() => signOut()}>
            <Text>Sign out</Text>
          </Button>
        </View>
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}
    />
  );
}
