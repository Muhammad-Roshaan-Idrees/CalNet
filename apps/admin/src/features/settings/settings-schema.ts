import { z } from "zod"

export type SiteSettings = {
  contactEmail: string
  supportEmail: string
  privacyEmail: string
  announcement: string
  updatedAt: string
}

const email = (label: string) => z.email(`Enter a valid ${label} email.`).trim().toLowerCase()

export const siteSettingsSchema = z.object({
  contactEmail: email("contact"),
  supportEmail: email("support"),
  privacyEmail: email("privacy"),
  announcement: z.string().trim().max(160, "Keep the announcement under 160 characters."),
})

export type SiteSettingsValues = z.infer<typeof siteSettingsSchema>
