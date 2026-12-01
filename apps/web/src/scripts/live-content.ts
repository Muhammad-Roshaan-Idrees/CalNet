/**
 * Live content from the admin console (admin.calnet.tech), applied after the page loads:
 * the newest published app release, the contact emails and the optional announcement.
 *
 * The site is built with the values in src/data and works without this script (or if
 * Supabase is unreachable); this only refreshes what changed since the last deploy.
 * It reads two public, read-only views of the database with the publishable key.
 */
import { formatReleaseDate, type AppRelease } from '@/data/release';

const SUPABASE_URL = import.meta.env.PUBLIC_SUPABASE_URL as string | undefined;
const SUPABASE_KEY = import.meta.env.PUBLIC_SUPABASE_KEY as string | undefined;
const CACHE_KEY = 'calnet:live-content:v1';
const CACHE_MAX_AGE_MS = 5 * 60 * 1000;
const TIMEOUT_MS = 5000;

type ReleaseRow = {
  version: string;
  released_at: string;
  apk_url: string | null;
  size_mb: number | string | null;
  min_android: string;
  play_store_url: string | null;
  notes: string[] | null;
};

type SettingsRow = {
  contact_email: string;
  support_email: string;
  privacy_email: string;
  announcement: string | null;
};

type LiveContent = { release: AppRelease | null; settings: SettingsRow | null; savedAt: number };

const isHttps = (value: string | null | undefined): value is string => typeof value === 'string' && /^https:\/\/\S+$/.test(value);
const isEmail = (value: unknown): value is string => typeof value === 'string' && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value);

function toRelease(row: ReleaseRow): AppRelease {
  return {
    version: row.version,
    releasedAt: row.released_at,
    apkUrl: isHttps(row.apk_url) ? row.apk_url : '',
    sizeMb: row.size_mb === null ? null : Number(row.size_mb),
    minAndroid: row.min_android,
    playStoreUrl: isHttps(row.play_store_url) ? row.play_store_url : '',
    notes: Array.isArray(row.notes) ? row.notes : [],
  };
}

async function getJson<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    headers: { apikey: SUPABASE_KEY ?? '', Accept: 'application/json' },
    signal,
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return (await response.json()) as T;
}

async function fetchLiveContent(): Promise<LiveContent | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const [releases, settings] = await Promise.all([
      getJson<ReleaseRow[]>(
        'app_releases?select=version,released_at,apk_url,size_mb,min_android,play_store_url,notes&is_published=eq.true&order=released_at.desc,created_at.desc&limit=1',
        controller.signal,
      ),
      getJson<SettingsRow[]>('site_settings?select=contact_email,support_email,privacy_email,announcement&limit=1', controller.signal),
    ]);
    return { release: releases[0] ? toRelease(releases[0]) : null, settings: settings[0] ?? null, savedAt: Date.now() };
  } catch {
    return null; // Not set up yet, offline, or blocked: keep the built-in content.
  } finally {
    clearTimeout(timer);
  }
}

function setText(selector: string, text: string) {
  document.querySelectorAll<HTMLElement>(selector).forEach((element) => (element.textContent = text));
}

function toggleVariant(name: string, isOn: boolean) {
  document.querySelectorAll<HTMLElement>(`[data-when="${name}"]`).forEach((element) => (element.hidden = !isOn));
  document.querySelectorAll<HTMLElement>(`[data-when="no-${name}"]`).forEach((element) => (element.hidden = isOn));
}

function applyRelease(release: AppRelease) {
  setText('[data-release="version"]', release.version);
  setText('[data-release="released"]', formatReleaseDate(release.releasedAt));
  setText('[data-release="size"]', release.sizeMb ? `${release.sizeMb} MB` : '—');
  setText('[data-release="requires"]', `Android ${release.minAndroid} or later`);

  document.querySelectorAll<HTMLAnchorElement>('[data-release-href="apk"]').forEach((link) => (link.href = release.apkUrl || '#'));
  document.querySelectorAll<HTMLAnchorElement>('[data-release-href="play"]').forEach((link) => (link.href = release.playStoreUrl || '#'));
  toggleVariant('apk', release.apkUrl.length > 0);
  toggleVariant('play', release.playStoreUrl.length > 0);

  const list = document.querySelector<HTMLElement>('[data-release-notes]');
  const template = list?.querySelector('li');
  if (list && template && release.notes.length > 0) {
    list.replaceChildren(
      ...release.notes.map((note) => {
        const item = template.cloneNode(true) as HTMLElement;
        const text = item.querySelector('[data-note-text]');
        if (text) text.textContent = note;
        return item;
      }),
    );
  }
}

function applySettings(settings: SettingsRow) {
  const emails: Record<string, unknown> = {
    contact: settings.contact_email,
    support: settings.support_email,
    privacy: settings.privacy_email,
  };
  document.querySelectorAll<HTMLAnchorElement>('[data-site-email]').forEach((link) => {
    const email = emails[link.dataset.siteEmail ?? ''];
    if (!isEmail(email)) return;
    const subject = link.dataset.mailSubject;
    link.href = `mailto:${email}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`;
    const textTarget = link.querySelector<HTMLElement>('[data-email-text]') ?? (link.children.length === 0 ? link : null);
    if (textTarget && isEmail(textTarget.textContent?.trim())) textTarget.textContent = email;
  });

  const banner = document.querySelector<HTMLElement>('[data-announcement]');
  const text = settings.announcement?.trim() ?? '';
  if (banner) {
    setText('[data-announcement-text]', text);
    banner.hidden = text.length === 0;
    const offset = banner.hidden ? 0 : banner.getBoundingClientRect().height + 8;
    document.documentElement.style.setProperty('--announcement-offset', `${Math.round(offset)}px`);
  }
}

function apply(content: LiveContent) {
  if (content.release) applyRelease(content.release);
  if (content.settings) applySettings(content.settings);
}

function readCache(): LiveContent | null {
  try {
    const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) ?? 'null') as LiveContent | null;
    return cached && Date.now() - cached.savedAt < CACHE_MAX_AGE_MS ? cached : null;
  } catch {
    return null;
  }
}

async function init() {
  if (!SUPABASE_URL || !SUPABASE_KEY) return;
  // Apply the last answer straight away so moving between pages doesn't flicker.
  const cached = readCache();
  if (cached) apply(cached);

  const fresh = await fetchLiveContent();
  if (!fresh) return;
  apply(fresh);
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(fresh));
  } catch {
    // Storage full or blocked: fine, the next page fetches again.
  }
}

void init();
