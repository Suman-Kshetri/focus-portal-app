import { Redirect, Stack } from 'expo-router';
import { useAuth } from '@/providers/AuthProvider';
import { useNotificationPermission } from '@/hooks/permissions/userNotificationPermissions';

export default function AppLayout() {
  const { isLoaded, isSignedIn } = useAuth();
  useNotificationPermission(isLoaded && !!isSignedIn);

  if (!isLoaded) return null;
  if (!isSignedIn) return <Redirect href="/welcome" />;

  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}
    />
  );
}
