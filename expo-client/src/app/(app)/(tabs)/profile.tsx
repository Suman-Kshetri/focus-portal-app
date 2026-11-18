import { router, useFocusEffect, type Href } from 'expo-router';
import {
  AtSign,
  CalendarDays,
  Mail,
  MapPin,
  Pencil,
  Settings,
  ShieldCheck,
} from 'lucide-react-native';
import { useCallback, useRef } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { InfoRow } from '@/components/profile/InfoRow';
import { MyActivity } from '@/components/profile/MyActivity';
import { Stat } from '@/components/profile/Stat';
import { Text } from '@/components/ui/text';
import { useMe } from '@/hooks/useMe';
import { useThemeColors } from '@/lib/theme';

const ACCENT = '#ff6900';
const ON_ACCENT = '#0c0a09';

export default function ProfileScreen() {
  const { data: user, loading, refreshing, error, refresh, retry } = useMe();
  const colors = useThemeColors();
  const firstFocus = useRef(true);

  // Reload when coming back from the edit screen.
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) firstFocus.current = false;
      else void refresh();
    }, [refresh]),
  );

  if (loading || !user) {
    return (
      <View className="flex-1 items-center justify-center gap-3 bg-background">
        {loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <>
            <Text>{error}</Text>
            <Pressable onPress={retry}>
              <Text className="font-semibold">Try again</Text>
            </Pressable>
          </>
        )}
      </View>
    );
  }

  const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username;
  const joined = new Date(user.createdAt).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background">
      <ScrollView
        contentContainerClassName="gap-4 p-4 pb-32"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      >
        <View className="flex-row items-center justify-between">
          <Text className="text-3xl font-bold">Profile</Text>
          <Pressable
            accessibilityLabel="Settings"
            onPress={() => router.push('/settings' as Href)}
            className="size-11 items-center justify-center rounded-full bg-card active:opacity-70"
          >
            <Settings size={20} color={colors.mutedForeground} />
          </Pressable>
        </View>

        <View className="overflow-hidden rounded-3xl bg-card">
          {user.bannerImage ? (
            <Image source={{ uri: user.bannerImage }} className="h-32 w-full" />
          ) : (
            <View className="h-32" style={{ backgroundColor: ACCENT, opacity: 0.25 }} />
          )}

          <View className="px-4 pb-4">
            <View className="-mt-12 flex-row items-end justify-between">
              <View className="size-24 items-center justify-center overflow-hidden rounded-full border-4 border-card bg-muted">
                {user.profilePicture ? (
                  <Image source={{ uri: user.profilePicture }} className="h-full w-full" />
                ) : (
                  <Text className="text-3xl font-bold text-muted-foreground">
                    {name.charAt(0).toUpperCase()}
                  </Text>
                )}
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/edit-profile' as Href)}
                className="flex-row items-center gap-2 rounded-full px-5 py-2.5 active:opacity-80"
                style={{ backgroundColor: ACCENT }}
              >
                <Pencil size={15} color={ON_ACCENT} />
                <Text className="text-sm font-semibold" style={{ color: ON_ACCENT }}>
                  Edit profile
                </Text>
              </Pressable>
            </View>

            <Text className="mt-3 text-2xl font-bold">{name}</Text>
            <Text className="text-muted-foreground">@{user.username}</Text>
            {!!user.bio && <Text className="mt-3 leading-6">{user.bio}</Text>}

            <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-1">
              {!!user.location && (
                <View className="flex-row items-center gap-1">
                  <MapPin size={14} color={colors.mutedForeground} />
                  <Text className="text-sm text-muted-foreground">{user.location}</Text>
                </View>
              )}
              <View className="flex-row items-center gap-1">
                <CalendarDays size={14} color={colors.mutedForeground} />
                <Text className="text-sm text-muted-foreground">Joined {joined}</Text>
              </View>
            </View>

            <View className="mt-4 flex-row rounded-2xl bg-muted">
              <Stat
                label="Followers"
                value={user.followersCount}
                onPress={() => router.push(`/user/${encodeURIComponent(user.username)}/followers` as Href)}
              />
              <Stat
                label="Following"
                value={user.followingCount}
                onPress={() => router.push(`/user/${encodeURIComponent(user.username)}/following` as Href)}
              />
            </View>
          </View>
        </View>

        <Text className="mt-1 text-lg font-semibold">Account</Text>
        <View className="overflow-hidden rounded-2xl bg-card">
          <InfoRow icon={AtSign} label="Username" value={user.username} />
          <InfoRow icon={Mail} label="Email" value={user.email} />
          <InfoRow icon={ShieldCheck} label="Role" value={user.role} />
        </View>

        <MyActivity userId={user.id} />
      </ScrollView>
    </SafeAreaView>
  );
}
