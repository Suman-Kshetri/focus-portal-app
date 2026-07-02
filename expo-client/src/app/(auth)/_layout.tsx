import { Redirect, Stack } from 'expo-router';
import { useAuth } from '@clerk/expo';

/** Signed-out screens. Signed-in users are sent straight to the app. */
export default function AuthLayout() {
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded) return null;
  if (isSignedIn) return <Redirect href="/home" />;

  return <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }} />;
}
