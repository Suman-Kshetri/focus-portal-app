import * as Application from 'expo-application';
import * as Updates from 'expo-updates';

const LATEST_RELEASE =
  'https://api.github.com/repos/Suman-Kshetri/focus-portal-app/releases/latest';

type Release = {
  tag_name: string;
  html_url: string;
  assets: { name: string; browser_download_url: string }[];
};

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

export const installedVersion = Application.nativeApplicationVersion;

/** A newer APK on GitHub, or null when the installed one is current. */
export async function findNewApk() {
  if (!installedVersion) return null;
  const res = await fetch(LATEST_RELEASE, { headers: { Accept: 'application/vnd.github+json' } });
  if (!res.ok) throw new Error('GitHub is not responding. Please try again later.');
  const release = (await res.json()) as Release;
  if (!isNewer(release.tag_name, installedVersion)) return null;
  const apk = release.assets.find((a) => a.name.endsWith('.apk'));
  return { version: release.tag_name, url: apk?.browser_download_url ?? release.html_url };
}

/** Downloads an over-the-air JavaScript update. True when a restart will apply one. */
export async function fetchJsUpdate() {
  if (!Updates.isEnabled) return false;
  const check = await Updates.checkForUpdateAsync();
  if (!check.isAvailable) return false;
  return (await Updates.fetchUpdateAsync()).isNew;
}
