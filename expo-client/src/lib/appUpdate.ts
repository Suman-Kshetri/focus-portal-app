import * as Application from 'expo-application';
import * as Updates from 'expo-updates';

const LATEST_RELEASE =
  'https://api.github.com/repos/Suman-Kshetri/focus-portal-app/releases/latest';

type Release = {
  tag_name: string;
  html_url: string;
  assets: { name: string; size: number; browser_download_url: string }[];
};

export type PendingUpdate =
  | { kind: 'apk'; version: string; size?: number; url: string }
  | { kind: 'patch' };

export const installedVersion = Application.nativeApplicationVersion;

/** True when `latest` (like "v1.3.0") is higher than `current` (like "1.2.0"). */
function isNewer(latest: string, current: string) {
  const parts = (v: string) =>
    v
      .replace(/^v/i, '')
      .split('.')
      .map((n) => parseInt(n, 10) || 0);
  const a = parts(latest);
  const b = parts(current);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff !== 0) return diff > 0;
  }
  return false;
}

async function findNewApk(): Promise<PendingUpdate | null> {
  if (!installedVersion) return null;
  const res = await fetch(LATEST_RELEASE, { headers: { Accept: 'application/vnd.github+json' } });
  if (res.status === 404) return null; // no published release yet
  if (res.status === 403 || res.status === 429) {
    throw new Error('GitHub rate limit reached. Try again later.');
  }
  if (!res.ok) throw new Error(`GitHub returned ${res.status}. Try again later.`);
  const release = (await res.json()) as Release;
  if (!isNewer(release.tag_name, installedVersion)) return null;
  const apk = release.assets.find((a) => a.name.endsWith('.apk'));
  return {
    kind: 'apk',
    version: release.tag_name.replace(/^v/i, ''),
    size: apk?.size,
    url: apk?.browser_download_url ?? release.html_url,
  };
}

async function findPatch(): Promise<PendingUpdate | null> {
  if (!Updates.isEnabled) return null;
  const check = await Updates.checkForUpdateAsync();
  return check.isAvailable || check.isRollBackToEmbedded ? { kind: 'patch' } : null;
}

/**
 * At most one item: a new APK already contains the newest JavaScript.
 * One source failing must not hide an update found by the other.
 */
export async function getPendingUpdates(): Promise<PendingUpdate[]> {
  const [apk, patch] = await Promise.allSettled([findNewApk(), findPatch()]);
  if (apk.status === 'fulfilled' && apk.value) return [apk.value];
  if (patch.status === 'fulfilled' && patch.value) return [patch.value];
  if (apk.status === 'rejected') throw apk.reason;
  if (patch.status === 'rejected') throw patch.reason;
  return [];
}

/** Downloads the over-the-air update and restarts into it. */
export async function applyPatch() {
  const result = await Updates.fetchUpdateAsync();
  if (!result.isNew && !result.isRollBackToEmbedded) {
    throw new Error('Nothing new was downloaded. Check again.');
  }
  await Updates.reloadAsync();
}
