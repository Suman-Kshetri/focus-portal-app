import { Stack, useLocalSearchParams } from 'expo-router';
import { FileScreen } from '@/components/file-folder/file-screen';

export default function FileRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <>
      {/* The header gives a back button and keeps the text below the status bar. */}
      <Stack.Screen options={{ headerShown: true, title: 'File' }} />
      <FileScreen key={id} id={id} />
    </>
  );
}
