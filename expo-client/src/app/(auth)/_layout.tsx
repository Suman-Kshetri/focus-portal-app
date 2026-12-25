import { Redirect, Stack } from 'expo-router';
import { useAuth } from '@/providers/AuthProvider';
import { useThemeColors } from '@/lib/theme';

export default function AuthLayout() {
  const { isSignedIn, isLoaded } = useAuth();
  const colors = useThemeColors();

  if (!isLoaded) return null;
  if (isSignedIn) return <Redirect href="/dashboard" />;

  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    />
  );
}
