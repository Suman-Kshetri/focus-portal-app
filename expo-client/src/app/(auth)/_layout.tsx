import { Redirect, Stack } from 'expo-router';
import { BASE_COLOR } from '@/components/DarkBackground';
import { useAuth } from '@/providers/AuthProvider';

export default function AuthLayout() {
  const { isSignedIn, isLoaded } = useAuth();

  if (!isLoaded) return null;
  if (isSignedIn) return <Redirect href="/dashboard" />;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: BASE_COLOR } }} />
  );
}
