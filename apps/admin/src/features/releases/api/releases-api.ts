import type { Release, ReleaseFormValues } from "@/features/releases/release-schema"
import { toApiError, unwrap } from "@/lib/api-error"
import { publicFileUrl, supabase } from "@/lib/supabase"

export const RELEASES_BUCKET = "app-releases"

type ReleaseRow = {
  id: string
  version: string
  released_at: string
  apk_url: string | null
  size_mb: number | string | null
  min_android: string
  play_store_url: string | null
  notes: string[] | null
  is_published: boolean
  updated_at: string
}

const RELEASE_COLUMNS = "id, version, released_at, apk_url, size_mb, min_android, play_store_url, notes, is_published, updated_at"

function toRelease(row: ReleaseRow): Release {
  return {
    id: row.id,
    version: row.version,
    releasedAt: row.released_at,
    apkUrl: row.apk_url,
    sizeMb: row.size_mb === null ? null : Number(row.size_mb),
    minAndroid: row.min_android,
    playStoreUrl: row.play_store_url,
    notes: row.notes ?? [],
    isPublished: row.is_published,
    updatedAt: row.updated_at,
  }
}

/** Newest first, the same order the website uses to pick the download. */
export async function listReleases(): Promise<Release[]> {
  const result = await supabase
    .from("app_releases")
    .select(RELEASE_COLUMNS)
    .order("released_at", { ascending: false })
    .order("created_at", { ascending: false })
  return ((unwrap(result) ?? []) as ReleaseRow[]).map(toRelease)
}

function toRow(values: ReleaseFormValues) {
  return {
    version: values.version.trim(),
    released_at: values.releasedAt,
    apk_url: values.apkUrl.trim() || null,
    size_mb: Number.isFinite(values.sizeMb) ? Math.round(values.sizeMb * 10) / 10 : null,
    min_android: values.minAndroid.trim(),
    play_store_url: values.playStoreUrl.trim() || null,
    notes: values.notes
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean),
    is_published: values.isPublished,
  }
}

export async function saveRelease(releaseId: string | undefined, values: ReleaseFormValues): Promise<Release> {
  const query = releaseId
    ? supabase.from("app_releases").update(toRow(values)).eq("id", releaseId).select(RELEASE_COLUMNS).maybeSingle()
    : supabase.from("app_releases").insert(toRow(values)).select(RELEASE_COLUMNS).single()
  const row = unwrap(await query) as ReleaseRow | null
  if (!row) throw new Error("This release no longer exists, or your access level can't change it.")
  return toRelease(row)
}

export async function setReleasePublished(releaseId: string, isPublished: boolean) {
  const result = await supabase.from("app_releases").update({ is_published: isPublished }).eq("id", releaseId).select("id").maybeSingle()
  if (!unwrap(result)) throw new Error("This release no longer exists, or your access level can't change it.")
}

export async function deleteRelease(releaseId: string) {
  const result = await supabase.from("app_releases").delete().eq("id", releaseId).select("id").maybeSingle()
  if (!unwrap(result)) throw new Error("This release no longer exists, or your access level can't delete it.")
}

/**
 * Uploads an APK to the public "app-releases" bucket and returns its download link.
 * Supabase's upload limit applies (50 MB on the Free plan unless raised in Storage settings).
 */
export async function uploadApk(file: File, version: string) {
  if (!file.name.toLowerCase().endsWith(".apk")) throw new Error("Choose an .apk file.")
  const safeVersion = /^\d+\.\d+\.\d+$/.test(version) ? version : "build"
  const path = `calnet-${safeVersion}-${Date.now().toString(36)}.apk`
  const { error } = await supabase.storage.from(RELEASES_BUCKET).upload(path, file, {
    contentType: "application/vnd.android.package-archive",
    cacheControl: "31536000",
    upsert: false,
  })
  if (error) {
    const message = error.message.toLowerCase()
    if (message.includes("exceeded") || message.includes("too large") || message.includes("413")) {
      throw new Error("The file is larger than your Supabase upload limit. Raise it in Storage settings, or host the APK elsewhere and paste its link.")
    }
    if (message.includes("bucket not found")) throw new Error("The app-releases bucket is missing. Run 0005_admin_panel.sql.")
    throw toApiError(error)
  }
  return { url: publicFileUrl(RELEASES_BUCKET, path), sizeMb: Math.round((file.size / 1024 / 1024) * 10) / 10 }
}
