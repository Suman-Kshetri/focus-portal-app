import { ActivityIndicator, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useMe } from '@/hooks/useMe';
import { useThemeColors } from '@/lib/theme';
import { useAuth } from '@/providers/AuthProvider';

export default function ProfileScreen() {
  const { signOut } = useAuth();
  const { data: me, loading, error, retry } = useMe();
  const colors = useThemeColors();
  const name = me?.firstName || me?.username;

  return (
    <Screen className="gap-4 pb-6">
      <View className="flex-row justify-end pt-2">
        <ThemeToggle />
      </View>

      <View className="flex-1 items-center justify-center gap-2">
        {me ? (
          <>
            <Avatar alt={name ?? 'Profile picture'} className="mb-2 size-24">
              {me.profilePicture ? <AvatarImage source={{ uri: me.profilePicture }} /> : null}
              <AvatarFallback>
                <Text variant="h3">{(name?.[0] ?? '?').toUpperCase()}</Text>
              </AvatarFallback>
            </Avatar>
            <Text variant="h2" className="border-b-0 pb-0">
              {name}
            </Text>
            <Text className="font-medium">@{me.username}</Text>
            <Text variant="muted">{me.email}</Text>
          </>
        ) : loading ? (
          <ActivityIndicator size="large" color={colors.primary} />
        ) : (
          <>
            <Text className="text-center text-destructive">{error}</Text>
            <Button variant="outline" onPress={retry}>
              <Text>Retry</Text>
            </Button>
          </>
        )}
      </View>

      <Button size="lg" variant="outline" onPress={() => signOut()}>
        <Text>Sign out</Text>
      </Button>
    </Screen>
  );
}
