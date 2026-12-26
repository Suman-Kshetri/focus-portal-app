import { File } from 'expo-file-system';
import type * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

/** Matches multer's per-image limit on the server (and keeps 4 images under Vercel's 4.5 MB limit). */
export const MAX_IMAGE_BYTES = 1024 * 1024;
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const PASSES = [
  { max: 1600, compress: 0.8 },
  { max: 1200, compress: 0.7 },
  { max: 900, compress: 0.6 },
  { max: 700, compress: 0.5 },
  { max: 500, compress: 0.4 },
];

const allowed = (type?: string | null) => !!type && ALLOWED_MIME.has(type.toLowerCase());

/**
 * expo-image-manipulator is not bundled in Expo Go. Import it lazily so a missing
 * native module doesn't crash the ask screen without a development build.
 */
async function getManipulator(): Promise<typeof import('expo-image-manipulator') | null> {
  try {
    return await import('expo-image-manipulator');
  } catch {
    return null;
  }
}

/** Expo's fetch (SDK 54+) serializes FormData with web-standard Blob/File parts, not { uri }. */
async function compressNative(uri: string, mod: typeof import('expo-image-manipulator')): Promise<File> {
  for (const pass of PASSES) {
    const rendered = await mod.ImageManipulator.manipulate(uri, {
      maxWidth: pass.max,
      maxHeight: pass.max,
    }).renderAsync();
    const result = await rendered.saveAsync({ format: mod.SaveFormat.JPEG, compress: pass.compress });
    const file = new File(result.uri);
    if (file.size <= MAX_IMAGE_BYTES) return file;
  }
  throw new Error('Image is too large. Please choose a smaller photo.');
}

async function compressWeb(file: globalThis.File): Promise<globalThis.File> {
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the selected image'));
      el.src = url;
    });
    const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not process the selected image');
    ctx.drawImage(image, 0, 0, width, height);

    for (const { compress } of PASSES) {
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Could not compress the image'))),
          'image/jpeg',
          compress,
        ),
      );
      if (blob.size <= MAX_IMAGE_BYTES) {
        return new globalThis.File([blob], 'question-image.jpg', { type: 'image/jpeg' });
      }
    }
    throw new Error('Image is too large. Please choose a smaller photo.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Returns a Blob/File part accepted by Expo's fetch and the server's image middleware,
 * compressing large or unsupported images to JPEG under 1 MB when possible.
 */
export async function prepareQuestionImage(
  asset: ImagePicker.ImagePickerAsset,
): Promise<Blob | globalThis.File> {
  if (Platform.OS === 'web') {
    const picked = (asset as ImagePicker.ImagePickerAsset & { file?: globalThis.File }).file;
    if (!picked) throw new Error('Could not read the selected image');
    if (allowed(picked.type) && picked.size <= MAX_IMAGE_BYTES) return picked;
    return compressWeb(picked);
  }

  let original: File | null = null;
  try {
    original = new File(asset.uri);
  } catch {
    // Content URIs or unreadable files are handled by the compressor below.
  }
  if (original && allowed(original.type) && original.size > 0 && original.size <= MAX_IMAGE_BYTES) {
    return original;
  }

  const mod = await getManipulator();
  if (mod) return compressNative(asset.uri, mod);

  // Expo Go without expo-image-manipulator: ask.tsx picks with quality compression,
  // so this is usually only reached for unusually large or unsupported files.
  if (original && !allowed(original.type)) {
    throw new Error('Only JPEG, PNG and WebP images are supported. Please choose another photo.');
  }
  throw new Error('Image is over 1 MB. Please choose a smaller photo.');
}
