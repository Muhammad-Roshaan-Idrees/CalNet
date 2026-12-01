import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import type { SiteSettings, SiteSettingsValues } from "@/features/settings/settings-schema"
import { unwrap } from "@/lib/api-error"
import { supabase } from "@/lib/supabase"

type SettingsRow = {
  contact_email: string
  support_email: string
  privacy_email: string
  announcement: string | null
  updated_at: string
}

const SETTINGS_COLUMNS = "contact_email, support_email, privacy_email, announcement, updated_at"

function toSettings(row: SettingsRow): SiteSettings {
  return {
    contactEmail: row.contact_email,
    supportEmail: row.support_email,
    privacyEmail: row.privacy_email,
    announcement: row.announcement ?? "",
    updatedAt: row.updated_at,
  }
}

export async function getSiteSettings() {
  const row = unwrap(await supabase.from("site_settings").select(SETTINGS_COLUMNS).maybeSingle()) as SettingsRow | null
  if (!row) throw new Error("Site settings are missing. Run 0005_admin_panel.sql.")
  return toSettings(row)
}

export async function saveSiteSettings(values: SiteSettingsValues) {
  const result = await supabase
    .from("site_settings")
    .update({
      contact_email: values.contactEmail,
      support_email: values.supportEmail,
      privacy_email: values.privacyEmail,
      announcement: values.announcement.trim() || null,
    })
    .eq("id", true)
    .select(SETTINGS_COLUMNS)
    .maybeSingle()
  const row = unwrap(result) as SettingsRow | null
  if (!row) throw new Error("Your access level can't change site settings.")
  return toSettings(row)
}

export const settingsKeys = { all: ["settings"] as const }

export function siteSettingsQuery() {
  return queryOptions({ queryKey: settingsKeys.all, queryFn: getSiteSettings })
}

export function useSaveSiteSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: saveSiteSettings,
    onSuccess: (settings) => {
      queryClient.setQueryData(settingsKeys.all, settings)
      toast.success("Saved. calnet.tech shows the change on its next page load.")
      return queryClient.invalidateQueries({ queryKey: ["activity"] })
    },
    onError: (error) => toast.error(error.message),
  })
}
