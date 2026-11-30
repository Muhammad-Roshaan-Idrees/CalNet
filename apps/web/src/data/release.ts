/**
 * The app build offered on the website.
 *
 * Today this file is the source of truth: edit it and redeploy. Later the admin panel
 * (admin.calnet.tech → Releases) will publish this to Supabase and the site will read the
 * latest published release from there, without a redeploy.
 */
export type AppRelease = {
  version: string;
  /** ISO date, YYYY-MM-DD. */
  releasedAt: string;
  /** Direct link to the .apk file. Empty until the first build is uploaded. */
  apkUrl: string;
  /** Approximate download size in MB. */
  sizeMb: number | null;
  /** Lowest Android version the build installs on. */
  minAndroid: string;
  /** Google Play listing. Empty until the app is live on the Play Store. */
  playStoreUrl: string;
  /** What changed in this version, one line each. */
  notes: readonly string[];
};

export const LATEST_RELEASE: AppRelease = {
  version: '0.1.0',
  releasedAt: '2026-11-30',
  apkUrl: '',
  sizeMb: null,
  minAndroid: '7.0',
  playStoreUrl: '',
  notes: [
    'Create your account with email and a 6-digit code',
    'Personal daily calorie and macro plan',
    'Profile, body measurements and preferences',
    'Works offline and syncs when you reconnect',
  ],
};

export const isApkAvailable = (release: AppRelease) => release.apkUrl.trim().length > 0;
export const isOnPlayStore = (release: AppRelease) => release.playStoreUrl.trim().length > 0;

export function formatReleaseDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}
