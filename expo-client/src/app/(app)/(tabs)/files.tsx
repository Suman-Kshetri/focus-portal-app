import { useLocalSearchParams } from 'expo-router';
import { FilesScreen } from '@/components/file-folder/files-screen';

export default function FilesRoute() {
  const { folderId } = useLocalSearchParams<{ folderId?: string }>();
  // An empty string means the top level.
  return <FilesScreen key={folderId || 'root'} folderId={folderId || null} />;
}
