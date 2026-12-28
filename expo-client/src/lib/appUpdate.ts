import * as Application from 'expo-application';
import { File, Paths } from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Updates from 'expo-updates';

const LATEST_RELEASE =
  'https://api.github.com/repos/Suman-Kshetri/focus-portal-app/releases/latest';

type Release = {
  tag_name: string;
  html_url: string;
  assets: { name: string; size: number; browser_download_url: string }[];
};

export type ApkFile = { url: string; size: number };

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
    if (diff) return diff > 0;
  }
  return false;
}

/** A newer release on GitHub, or null when the installed one is current. */
export async function findNewApk() {
  if (!installedVersion) return null;
  const res = await fetch(LATEST_RELEASE, { headers: { Accept: 'application/vnd.github+json' } });
  if (!res.ok) throw new Error('GitHub is not responding. Please try again later.');
  const release = (await res.json()) as Release;
  if (!isNewer(release.tag_name, installedVersion)) return null;
  const apk = release.assets.find((a) => a.name.endsWith('.apk'));
  return {
    version: release.tag_name,
    page: release.html_url,
    file: apk ? { url: apk.browser_download_url, size: apk.size } : null,
  };
}

/** Downloads the APK into the app's cache, then opens Android's installer. */
export async function installApk(
  version: string,
  { url, size }: ApkFile,
  onProgress: (percent: number) => void,
) {
  const target = new File(Paths.cache, `focus-portal-${version.replace(/[^\w.-]/g, '')}.apk`);

  // Reuse a complete earlier download, for example after cancelling the install.
  if (!target.exists || target.size !== size) {
    await File.downloadFileAsync(url, target, {
      idempotent: true,
      onProgress: ({ bytesWritten }) =>
        onProgress(Math.min(100, Math.floor((bytesWritten / size) * 100))),
    });
    if (target.size !== size) {
      target.delete();
      throw new Error('The download was incomplete. Please try again.');
    }
  }

  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: target.contentUri,
    type: 'application/vnd.android.package-archive',
    flags: 1, // grant the installer read access to the file
  });
}

/** Downloads an over-the-air JavaScript update. True when a restart will apply one. */
export async function fetchJsUpdate() {
  if (!Updates.isEnabled) return false;
  const { isAvailable } = await Updates.checkForUpdateAsync();
  return isAvailable && (await Updates.fetchUpdateAsync()).isNew;
}
