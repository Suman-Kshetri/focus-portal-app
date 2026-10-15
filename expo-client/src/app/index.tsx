import { useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import DarkBackground from '@/components/DarkBackground';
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
    <DarkBackground>
      <View className="flex-1 items-center justify-center">
        <View className="h-32 w-32 items-center justify-center rounded-lg bg-white">
          <Image
            source={require('../../assets/images/icon.png')}
            accessibilityLabel="Focus Portal logo"
            resizeMode="contain"
            className="h-24 w-24"
          />
        </View>
        <Text
          className="mt-5 text-[32px] tracking-wide text-foreground"
          style={{ fontFamily: 'Outfit_700Bold' }}
        >
          Focus <Text className="text-muted-foreground">Portal</Text>
        </Text>
      </View>
    </DarkBackground>
  );
}
