import type { DocumentPickerAsset } from 'expo-document-picker';

export async function uploadSize(asset: DocumentPickerAsset): Promise<number> {
  if (!asset.file) throw new Error('Could not read the file');
  return asset.file.size;
}

export async function putUpload(
  asset: DocumentPickerAsset,
  uploadUrl: string,
  mimeType: string,
  onProgress: (fraction: number) => void,
): Promise<void> {
  const file = asset.file;
  if (!file) throw new Error('Could not read the file');
  onProgress(0);
  let res: Response;
  try {
    res = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': mimeType },
      body: file,
    });
  } catch {
    throw new Error('Network error while uploading');
  }
  if (!res.ok) throw new Error(`Storage rejected the upload (${res.status})`);
  onProgress(1);
}
