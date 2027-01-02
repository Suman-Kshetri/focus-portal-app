import { useMutation } from '@tanstack/react-query';
import {
  Alert,
  ActivityIndicator,
  Image,
  Linking,
  RefreshControl,
  ScrollView,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackButton } from '@/components/BackButton';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useAppUpdates } from '@/hooks/useAppUpdates';
import { applyPatch, installedVersion, type PendingUpdate } from '@/lib/appUpdate';

function describe(update: PendingUpdate) {
  if (update.kind === 'patch') return 'Quick patch · restarts the app';
  const size = update.size ? ` · ${(update.size / 1024 / 1024).toFixed(1)} MB` : '';
  return `Version ${update.version}${size}`;
}

function UpdateRow({ update }: { update: PendingUpdate }) {
  const install = useMutation({
    mutationFn: async () => {
      if (update.kind === 'apk') await Linking.openURL(update.url);
      else await applyPatch();
    },
    onError: (e) => Alert.alert('Update failed', e.message),
  });

  return (
    <View className="flex-row items-center gap-3 py-3">
      <Image source={require('../../../assets/images/icon.png')} className="size-12 rounded-xl" />
      <View className="flex-1">
        <Text numberOfLines={1}>Focus Portal</Text>
        <Text variant="muted">{describe(update)}</Text>
      </View>
      <Button
        variant="outline"
        className="min-w-24 rounded-full"
        disabled={install.isPending}
        onPress={() => install.mutate()}
      >
        {install.isPending ? <ActivityIndicator /> : <Text>Update</Text>}
      </Button>
    </View>
  );
}

export default function UpdatesScreen() {
  const { data = [], error, isFetching, refetch } = useAppUpdates();

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center gap-2 px-2">
        <BackButton fallback="/settings" />
        <Text className="text-2xl">Pending downloads</Text>
      </View>

      <ScrollView
        contentContainerClassName="p-4"
        refreshControl={<RefreshControl refreshing={isFetching} onRefresh={() => void refetch()} />}
      >
        <Text className="text-lg font-bold">Updates ({data.length})</Text>

        {data.map((update) => (
          <UpdateRow key={update.kind} update={update} />
        ))}

        {data.length === 0 && (
          <View className="items-center gap-3 py-12">
            <Text variant="muted" className="text-center">
              {isFetching
                ? 'Checking…'
                : error
                  ? error.message
                  : `You have the latest version${installedVersion ? ` (${installedVersion})` : ''}.`}
            </Text>
            <Button variant="outline" disabled={isFetching} onPress={() => void refetch()}>
              <Text>Check again</Text>
            </Button>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
