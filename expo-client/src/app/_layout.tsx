import '../../global.css';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { Mulish_500Medium, Mulish_700Bold } from '@expo-google-fonts/mulish';
import { Outfit_400Regular, Outfit_700Bold } from '@expo-google-fonts/outfit';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PortalHost } from '@rn-primitives/portal';
import { useColorScheme } from 'nativewind';
import { QueryClientProvider } from '@tanstack/react-query';
import { Text } from '@/components/ui/text';
import { NAV_THEME } from '@/lib/theme';
import { queryClient } from '@/lib/tanstack-query/queryClient';
import { AuthProvider } from '@/providers/AuthProvider';
import {
  getAccessToken,
  getSessionSnapshot,
  isSessionCurrent,
  refreshAccessToken,
} from '@/lib/session';
import { configureFilesApi } from '@/api/files.api';

const googleClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const googleIosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
const apiUrl = process.env.EXPO_PUBLIC_API_URL;

SplashScreen.preventAutoHideAsync();
configureFilesApi({
  getAccessToken,
  refreshAccessToken,
  getSessionSnapshot,
  isSessionCurrent,
});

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

  const missing = [
    !googleClientId && 'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID',
    Platform.OS === 'ios' && !googleIosClientId && 'EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID',
    !apiUrl && 'EXPO_PUBLIC_API_URL',
  ].filter(Boolean);

  if (missing.length > 0) {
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
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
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
      </AuthProvider>
    </QueryClientProvider>
  );
}
