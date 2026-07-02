import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Redirect, Stack } from 'expo-router';
import { useAuth } from '@clerk/expo';
import { useApi } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import PrimaryButton from '../../components/PrimaryButton';

type SyncState = 'syncing' | 'ready' | 'error';

export default function AppLayout() {
  const { isLoaded, isSignedIn } = useAuth();
  const api = useApi();
  const [state, setState] = useState<SyncState>('syncing');
  const started = useRef(false);

  const sync = useCallback(async () => {
    setState('syncing');
    try {
      await api(ENDPOINTS.users.sync, { method: 'POST' });
      setState('ready');
    } catch {
      setState('error');
    }
  }, [api]);

  // Run once per visit to the signed-in area; the ref stops re-runs if `api` changes identity
  useEffect(() => {
    if (!isLoaded || !isSignedIn || started.current) return;
    started.current = true;
    void sync();
  }, [isLoaded, isSignedIn, sync]);

  if (!isLoaded) return null;
  if (!isSignedIn) return <Redirect href="/welcome" />;

  if (state === 'syncing') {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator size="large" color="#2f8bff" />
      </View>
    );
  }

  if (state === 'error') {
    return (
      <View className="flex-1 items-center justify-center gap-4 px-8">
        <Text className="text-center font-gothic text-[15px] text-neutral-500 dark:text-neutral-400">
          Couldn't reach the server. Check your connection and try again.
        </Text>
        <View className="w-full">
          <PrimaryButton title="Retry" onPress={sync} />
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
