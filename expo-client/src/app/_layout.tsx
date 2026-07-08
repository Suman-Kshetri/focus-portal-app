import '../../global.css';
import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { ClerkProvider } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import { Mulish_500Medium, Mulish_700Bold } from '@expo-google-fonts/mulish';
import { Outfit_400Regular, Outfit_700Bold } from '@expo-google-fonts/outfit';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useColorScheme } from 'nativewind';
import { NAV_THEME } from '@/lib/theme';

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;
const apiUrl = process.env.EXPO_PUBLIC_API_URL;

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Mulish_500Medium,
    Mulish_700Bold,
    Outfit_400Regular,
    Outfit_700Bold,
  });
  const { colorScheme } = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync();
  }, [loaded, error]);

  if (!loaded && !error) return null;

  if (!publishableKey || !apiUrl) {
    const missing = [
      !publishableKey && 'EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY',
      !apiUrl && 'EXPO_PUBLIC_API_URL',
    ].filter(Boolean);
    return (
      <View className="flex-1 items-center justify-center bg-paper px-8 dark:bg-ink">
        <Text className="mb-2 text-center text-lg font-bold text-ink dark:text-white">
          Missing .env values
        </Text>
        <Text className="text-center text-neutral-500 dark:text-neutral-400">
          {missing.join(', ')}
          {'\n\n'}Add them to .env, then restart Metro with: pnpm expo start -c
        </Text>
      </View>
    );
  }

  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <SafeAreaProvider>
        <ThemeProvider value={NAV_THEME[scheme]}>
          <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
          {/* One background for every screen; screens themselves stay transparent */}
          <View className="flex-1 bg-paper dark:bg-ink">
            <Stack
              screenOptions={{
                headerShown: false,
                animation: 'fade',
                contentStyle: { backgroundColor: 'transparent' },
              }}
            />
          </View>
        </ThemeProvider>
      </SafeAreaProvider>
    </ClerkProvider>
  );
}
