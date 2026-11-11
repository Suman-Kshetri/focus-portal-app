import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FilesScreen } from '@/components/file-folder/files-screen';

export default function FilesRoute() {
  const { folderId } = useLocalSearchParams<{ folderId?: string }>();
  const [grid, setGrid] = useState(true);

  // Key by folder so each folder keeps its own scroll/loading state, while
  // layout preference lives here and survives folder navigation.
  return (
    <FilesScreen
      key={folderId || 'root'}
      folderId={folderId || null}
      grid={grid}
      onGridChange={setGrid}
    />
  );
}
