import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { fileApi } from '@/api/files.api';

const MAX_FILES = 10;

// Android often reports a generic type for .md files, so trust the extension first.
const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  md: 'text/markdown',
  txt: 'text/plain',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
};

async function uploadOne(
  asset: DocumentPicker.DocumentPickerAsset,
  folder: string | null,
  onProgress: (fraction: number) => void,
) {
  const info = await FileSystem.getInfoAsync(asset.uri);
  if (!info.exists) throw new Error('Could not read the file');

  const extension = asset.name.split('.').pop()?.toLowerCase() ?? '';
  const mimeType = MIME_BY_EXTENSION[extension] ?? asset.mimeType ?? 'application/octet-stream';

  const { fileId, uploadUrl } = await fileApi.createUpload({
    fileName: asset.name,
    mimeType,
    size: info.size,
    folder,
  });

  const task = FileSystem.createUploadTask(
    uploadUrl,
    asset.uri,
    {
      httpMethod: 'PUT',
      uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
      headers: { 'Content-Type': mimeType },
    },
    ({ totalBytesSent, totalBytesExpectedToSend }) =>
      onProgress(totalBytesSent / totalBytesExpectedToSend),
  );
  const result = await task.uploadAsync();
  if (!result || result.status < 200 || result.status >= 300) {
    throw new Error(`Storage rejected the upload (${result?.status ?? 'no response'})`);
  }
  await fileApi.completeUpload(fileId);
}

/** Uploads up to 10 picked files and returns a message for each one that failed. */
export async function pickAndUpload(
  folder: string | null,
  onProgress: (label: string) => void,
): Promise<string[]> {
  const picked = await DocumentPicker.getDocumentAsync({
    multiple: true,
    copyToCacheDirectory: true,
  });
  if (picked.canceled) return [];

  const assets = picked.assets.slice(0, MAX_FILES);
  const failures: string[] = [];
  for (const [index, asset] of assets.entries()) {
    try {
      await uploadOne(asset, folder, (fraction) =>
        onProgress(`${index + 1}/${assets.length} · ${Math.round(fraction * 100)}%`),
      );
    } catch (error) {
      failures.push(`${asset.name}: ${error instanceof Error ? error.message : 'failed'}`);
    }
  }
  if (picked.assets.length > MAX_FILES) {
    failures.push(`Only the first ${MAX_FILES} files were uploaded`);
  }
  return failures;
}
