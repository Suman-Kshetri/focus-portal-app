import '../../global.css';
import { useEffect } from 'react';
import { View } from 'react-native';
import { Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { ClerkProvider } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import { Mulish_500Medium, Mulish_700Bold } from '@expo-google-fonts/mulish';
import { Outfit_400Regular, Outfit_700Bold } from '@expo-google-fonts/outfit';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PortalHost } from '@rn-primitives/portal';
import { useColorScheme } from 'nativewind';
import { Text } from '@/components/ui/text';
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
      <View className="flex-1 items-center justify-center gap-2 bg-background px-8">
        <Text variant="large" className="text-center">
          Missing .env values
        </Text>
        <Text variant="muted" className="text-center">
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
          <View className="flex-1 bg-background">
            <Stack
              screenOptions={{
                headerShown: false,
                animation: 'fade',
                contentStyle: { backgroundColor: 'transparent' },
              }}
            />
          </View>
          <PortalHost />
        </ThemeProvider>
      </SafeAreaProvider>
    </ClerkProvider>
  );
}
