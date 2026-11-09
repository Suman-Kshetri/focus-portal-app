import type { DocumentPickerAsset } from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';

export async function uploadSize(asset: DocumentPickerAsset): Promise<number> {
  const info = await FileSystem.getInfoAsync(asset.uri);
  if (!info.exists) throw new Error('Could not read the file');
  return info.size;
}

export async function putUpload(
  asset: DocumentPickerAsset,
  uploadUrl: string,
  mimeType: string,
  onProgress: (fraction: number) => void,
): Promise<void> {
  const task = FileSystem.createUploadTask(
    uploadUrl,
    asset.uri,
    {
      httpMethod: 'PUT',
      uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
      headers: { 'Content-Type': mimeType },
    },
    ({ totalBytesSent, totalBytesExpectedToSend }) => {
      if (totalBytesExpectedToSend > 0) onProgress(totalBytesSent / totalBytesExpectedToSend);
    },
  );
  const result = await task.uploadAsync();
  if (!result || result.status < 200 || result.status >= 300) {
    throw new Error(`Storage rejected the upload (${result?.status ?? 'no response'})`);
  }
  onProgress(1);
}
