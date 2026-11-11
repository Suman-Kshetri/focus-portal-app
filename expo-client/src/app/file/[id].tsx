import { Redirect, Stack, useLocalSearchParams } from 'expo-router';
import { FileScreen } from '@/components/file-folder/file-screen';
import { useAuth } from '@/providers/AuthProvider';

export default function FileRoute() {
  const { isLoaded, isSignedIn } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();

  if (!isLoaded) return null;
  if (!isSignedIn) return <Redirect href="/welcome" />;

  return (
    <>
      {/* The header gives a back button and keeps the text below the status bar. */}
      <Stack.Screen options={{ headerShown: true, title: 'File' }} />
      <FileScreen key={id} id={id} />
    </>
  );
}
