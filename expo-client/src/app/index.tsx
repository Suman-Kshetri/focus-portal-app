import { useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuth } from '@clerk/expo';

const MIN_LAUNCH_MS = 1800;

/** Launch screen: shows the brand, waits for Clerk to load, then routes by auth state. */
export default function LaunchScreen() {
  const { isLoaded, isSignedIn } = useAuth();
  const [minElapsed, setMinElapsed] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMinElapsed(true), MIN_LAUNCH_MS);
    return () => clearTimeout(t);
  }, []);

  if (isLoaded && minElapsed) return <Redirect href={isSignedIn ? '/home' : '/welcome'} />;

  return (
    <View className="flex-1 items-center justify-center">
      <Image source={require('../../assets/images/focus-portal-logo.png')} className="h-[150px] w-[150px]" resizeMode="contain" />
      <Text className="mt-3 font-gothic-bold text-[32px] tracking-wide text-ink dark:text-white">
        Focus <Text className="text-brand dark:text-brand-light">Portal</Text>
      </Text>
      <Text className="mt-1.5 font-gothic text-sm tracking-widest text-neutral-500 dark:text-neutral-400">Enter the zone.</Text>
    </View>
  );
}
