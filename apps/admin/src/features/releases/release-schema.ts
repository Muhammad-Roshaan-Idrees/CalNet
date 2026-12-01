import { z } from "zod"

export type Release = {
  id: string
  version: string
  /** YYYY-MM-DD */
  releasedAt: string
  apkUrl: string | null
  sizeMb: number | null
  minAndroid: string
  playStoreUrl: string | null
  notes: string[]
  isPublished: boolean
  updatedAt: string
}

const optionalHttps = (message: string, pattern = /^https:\/\/\S+$/) =>
  z
    .string()
    .trim()
    .refine((value) => value === "" || pattern.test(value), message)

export const releaseFormSchema = z.object({
  version: z
    .string()
    .trim()
    .regex(/^\d+\.\d+\.\d+$/, "Use three numbers, like 1.2.0 (the version in app.json)."),
  releasedAt: z.iso.date("Pick the release date."),
  apkUrl: optionalHttps("The APK link must start with https://."),
  /** NaN while empty: the size is optional. */
  sizeMb: z
    .union([z.number(), z.nan()])
    .refine((size) => Number.isNaN(size) || (size >= 0.1 && size <= 2000), "Enter a size between 0.1 and 2000 MB, or leave it empty."),
  minAndroid: z.string().trim().min(1, "Enter the lowest Android version, e.g. 7.0.").max(10, "Too long."),
  playStoreUrl: optionalHttps("Use the Play Store link (https://play.google.com/…).", /^https:\/\/play\.google\.com\/\S+$/),
  notes: z
    .string()
    .max(2000, "Keep the notes shorter.")
    .refine((text) => text.split(/\r?\n/).filter((line) => line.trim()).length <= 12, "Up to 12 lines."),
  isPublished: z.boolean(),
})

export type ReleaseFormValues = z.infer<typeof releaseFormSchema>

/** Mirrors the website: the newest published release is the one offered for download. */
export function liveRelease(releases: Release[]) {
  return releases.find((release) => release.isPublished) ?? null
}
