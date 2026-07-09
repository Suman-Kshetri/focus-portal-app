import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useAuth, useUser } from '@clerk/expo';
import { useApi } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import { Screen } from '@/components/Screen';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

type Me = {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  profilePicture: string;
};

export default function HomeScreen() {
  const { user } = useUser();
  const { signOut } = useAuth();
  const api = useApi();
  const [me, setMe] = useState<Me | null>(null);
  const [failed, setFailed] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    api<Me>(ENDPOINTS.users.me)
      .then(setMe)
      .catch(() => setFailed(true));
  }, [api]);

  const avatar = me?.profilePicture || user?.imageUrl;
  const name = me?.firstName || user?.firstName;
  const email = me?.email ?? user?.primaryEmailAddress?.emailAddress;

  return (
    <Screen className="gap-4 pb-6">
      <View className="flex-row justify-end pt-2">
        <ThemeToggle />
      </View>

      <View className="flex-1 items-center justify-center gap-2">
        <Avatar alt={name ?? 'Profile picture'} className="mb-2 size-24">
          {avatar ? <AvatarImage source={{ uri: avatar }} /> : null}
          <AvatarFallback>
            <Text variant="h3">{(name?.[0] ?? '?').toUpperCase()}</Text>
          </AvatarFallback>
        </Avatar>
        <Text variant="h2" className="border-b-0 pb-0">
          Hi{name ? `, ${name}` : ''}
        </Text>
        {me && <Text className="font-medium">@{me.username}</Text>}
        {!!email && <Text variant="muted">{email}</Text>}
        {failed && (
          <Text className="text-[13px] text-destructive">
            Couldn't load your profile from the server.
          </Text>
        )}
      </View>

      <Button size="lg" variant="outline" onPress={() => signOut()}>
        <Text>Sign out</Text>
      </Button>
    </Screen>
  );
}
