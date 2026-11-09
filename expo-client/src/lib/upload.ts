import * as DocumentPicker from 'expo-document-picker';
import { fileApi } from '@/api/files.api';
import {
  ApiError,
  SessionChangedError,
  assertSessionCurrent,
  getCurrentAccountId,
  getSessionSnapshot,
  isSessionCurrent,
  type SessionSnapshot,
} from '@/lib/session';
import { getStoredItem, removeStoredItem, setStoredItem } from '@/lib/storage';
import { putUpload, uploadSize } from './uploadTransport';

const MAX_FILES = 10;
const MAX_RECOVERY_AGE_MS = 2 * 60 * 60 * 1000;
const UNRECOVERABLE_STATUSES = new Set([400, 404, 409]);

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

type PendingUpload = { id: string; fileName: string; createdAt: number };

const pendingKey = (accountId: string) => `fp.pendingUploads.${accountId}`;

let recoveryQueue: Promise<void> = Promise.resolve();
const withRecoveryLock = <T>(task: () => Promise<T>): Promise<T> => {
  const run = recoveryQueue.then(task, task);
  recoveryQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
};

async function readPending(accountId: string): Promise<PendingUpload[]> {
  try {
    const raw = await getStoredItem(pendingKey(accountId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PendingUpload =>
        !!item &&
        typeof item === 'object' &&
        typeof (item as PendingUpload).id === 'string' &&
        typeof (item as PendingUpload).fileName === 'string' &&
        typeof (item as PendingUpload).createdAt === 'number',
    );
  } catch {
    return [];
  }
}

async function writePending(accountId: string, items: PendingUpload[]) {
  const key = pendingKey(accountId);
  if (items.length === 0) {
    await removeStoredItem(key);
    return;
  }
  await setStoredItem(key, JSON.stringify(items));
}

const updatePending = (accountId: string, update: (items: PendingUpload[]) => PendingUpload[]) =>
  withRecoveryLock(async () => {
    const current = await readPending(accountId);
    await writePending(accountId, update(current));
  });

const trackPending = (accountId: string, item: PendingUpload) =>
  updatePending(accountId, (items) => [
    ...items.filter((existing) => existing.id !== item.id),
    item,
  ]).catch((error) => {
    if (__DEV__) console.warn('Could not persist upload recovery ID', error);
  });

const untrackPending = (accountId: string, id: string) =>
  updatePending(accountId, (items) => items.filter((existing) => existing.id !== id)).catch(
    (error) => {
      if (__DEV__) console.warn('Could not update upload recovery list', error);
    },
  );

let reconciling: Promise<number> | null = null;

/** Retries or cleans up uploads whose completion was interrupted for this account. */
export function reconcilePendingUploads(): Promise<number> {
  reconciling ??= reconcileUploads()
    .catch(() => 0)
    .finally(() => {
      reconciling = null;
    });
  return reconciling;
}

async function reconcileUploads(): Promise<number> {
  const snapshot = getSessionSnapshot();
  if (!isSessionCurrent(snapshot)) return 0;
  const accountId = await getCurrentAccountId();
  if (!accountId || !isSessionCurrent(snapshot)) return 0;

  const pending = await withRecoveryLock(() => readPending(accountId));
  if (pending.length === 0) return 0;

  const remaining: PendingUpload[] = [];
  let changed = false;
  for (const item of pending) {
    if (!isSessionCurrent(snapshot)) {
      remaining.push(item);
      continue;
    }
    try {
      await fileApi.completeUpload(item.id);
      changed = true;
    } catch (error) {
      if (error instanceof SessionChangedError || !isSessionCurrent(snapshot)) {
        remaining.push(item);
        continue;
      }
      const unrecoverable =
        (error instanceof ApiError && UNRECOVERABLE_STATUSES.has(error.status)) ||
        Date.now() - item.createdAt > MAX_RECOVERY_AGE_MS;
      if (unrecoverable) {
        if (isSessionCurrent(snapshot)) {
          await fileApi.cancelUpload(item.id).catch(() => null);
        }
        changed = true;
        continue;
      }
      remaining.push(item);
    }
  }

  await withRecoveryLock(async () => {
    const latest = await readPending(accountId);
    const remainingIds = new Set(remaining.map((item) => item.id));
    const handledIds = new Set(pending.map((item) => item.id));
    const merged = [
      ...remaining,
      ...latest.filter((item) => !handledIds.has(item.id) && !remainingIds.has(item.id)),
    ];
    await writePending(accountId, merged);
  }).catch(() => undefined);

  return changed ? 1 : 0;
}

async function uploadOne(
  snapshot: SessionSnapshot,
  accountId: string,
  asset: DocumentPicker.DocumentPickerAsset,
  folder: string | null,
  onProgress: (fraction: number) => void,
) {
  assertSessionCurrent(snapshot);
  const size = await uploadSize(asset);
  assertSessionCurrent(snapshot);

  const extension = asset.name.split('.').pop()?.toLowerCase() ?? '';
  const mimeType = MIME_BY_EXTENSION[extension] ?? asset.mimeType ?? 'application/octet-stream';

  const { fileId, uploadUrl } = await fileApi.createUpload({
    fileName: asset.name,
    mimeType,
    size,
    folder,
  });
  await trackPending(accountId, { id: fileId, fileName: asset.name, createdAt: Date.now() });
  assertSessionCurrent(snapshot);

  try {
    await putUpload(asset, uploadUrl, mimeType, onProgress);
  } catch (error) {
    if (isSessionCurrent(snapshot)) {
      await fileApi.cancelUpload(fileId).catch(() => null);
      await untrackPending(accountId, fileId);
    }
    throw error;
  }

  assertSessionCurrent(snapshot);
  try {
    await fileApi.completeUpload(fileId);
    await untrackPending(accountId, fileId);
  } catch (error) {
    if (error instanceof SessionChangedError || !isSessionCurrent(snapshot)) throw error;
    if (error instanceof ApiError && UNRECOVERABLE_STATUSES.has(error.status)) {
      await fileApi.cancelUpload(fileId).catch(() => null);
      await untrackPending(accountId, fileId);
    }
    throw error;
  }
  onProgress(1);
}

/** Uploads up to 10 picked files and returns a message for each one that failed. */
export async function pickAndUpload(
  folder: string | null,
  onProgress: (label: string) => void,
): Promise<string[]> {
  const snapshot = getSessionSnapshot();
  assertSessionCurrent(snapshot);
  await reconcilePendingUploads();
  assertSessionCurrent(snapshot);

  const picked = await DocumentPicker.getDocumentAsync({
    multiple: true,
    copyToCacheDirectory: true,
    base64: false,
  });
  assertSessionCurrent(snapshot);
  if (picked.canceled) return [];

  const accountId = await getCurrentAccountId();
  assertSessionCurrent(snapshot);
  if (!accountId) throw new Error('Could not identify the signed-in account');

  const assets = picked.assets.slice(0, MAX_FILES);
  const failures: string[] = [];
  for (const [index, asset] of assets.entries()) {
    assertSessionCurrent(snapshot);
    try {
      await uploadOne(snapshot, accountId, asset, folder, (fraction) =>
        onProgress(`${index + 1}/${assets.length} · ${Math.round(fraction * 100)}%`),
      );
    } catch (error) {
      if (error instanceof SessionChangedError || !isSessionCurrent(snapshot)) throw error;
      failures.push(`${asset.name}: ${error instanceof Error ? error.message : 'failed'}`);
    }
  }
  if (picked.assets.length > MAX_FILES) {
    failures.push(`Only the first ${MAX_FILES} files were uploaded`);
  }
  return failures;
}
