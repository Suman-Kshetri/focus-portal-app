import { useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuth } from '@/providers/AuthProvider';

const MIN_LAUNCH_MS = 1800;

export default function LaunchScreen() {
  const { isLoaded, isSignedIn } = useAuth();
  const [minElapsed, setMinElapsed] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMinElapsed(true), MIN_LAUNCH_MS);
    return () => clearTimeout(t);
  }, []);

  if (isLoaded && minElapsed) return <Redirect href={isSignedIn ? '/dashboard' : '/welcome'} />;

  return (
    <View className="flex-1 items-center justify-center">
      <Image
        source={require('../../assets/images/focus-portal-logo.png')}
        className="h-[150px] w-[150px]"
        resizeMode="contain"
      />
      <Text className="mt-3 font-gothic-bold text-[32px] tracking-wide text-foreground">
        Focus <Text className="text-muted-foreground">Portal</Text>
      </Text>
    </View>
  );
}
