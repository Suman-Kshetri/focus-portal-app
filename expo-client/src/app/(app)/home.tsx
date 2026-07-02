import { useEffect, useRef, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { useAuth, useUser } from '@clerk/expo';
import { useApi } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import Screen from '../../components/Screen';
import PrimaryButton from '../../components/PrimaryButton';
import ThemeToggle from '../../components/ThemeToggle';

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

  return (
    <Screen className="flex-1 gap-4 px-6 pb-6">
      <View className="flex-1 items-center justify-center gap-2">
        {avatar ? (
          <Image source={{ uri: avatar }} className="mb-2 h-[88px] w-[88px] rounded-full" />
        ) : null}
        <Text className="font-gothic-bold text-[28px] text-ink dark:text-white">
          Hi{name ? `, ${name}` : ''}
        </Text>
        {me && (
          <Text className="font-gothic text-[15px] text-brand dark:text-brand-light">
            @{me.username}
          </Text>
        )}
        <Text className="font-gothic text-[15px] text-neutral-500 dark:text-neutral-400">
          {me?.email ?? user?.primaryEmailAddress?.emailAddress}
        </Text>
        {failed && (
          <Text className="font-gothic text-[13px] text-red-500 dark:text-red-400">
            Couldn't load your profile from the server.
          </Text>
        )}
      </View>
      <ThemeToggle />
      <PrimaryButton title="Sign out" onPress={() => signOut()} />
    </Screen>
  );
}
