import { zodResolver } from "@hookform/resolvers/zod"
import { useQuery } from "@tanstack/react-query"
import { useEffect } from "react"
import { useForm, useWatch } from "react-hook-form"

import { QueryErrorRow } from "@/components/data-table/query-error"
import { TextField } from "@/components/form/text-field"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { FieldGroup } from "@/components/ui/field"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { usePermissions } from "@/features/auth/auth-context"
import { siteSettingsQuery, useSaveSiteSettings } from "@/features/settings/api/settings-api"
import { siteSettingsSchema, type SiteSettingsValues } from "@/features/settings/settings-schema"
import { formatRelativeTime } from "@/lib/format"

const EMPTY: SiteSettingsValues = { contactEmail: "", supportEmail: "", privacyEmail: "", announcement: "" }

export function SiteSettingsPage() {
  const { canEdit } = usePermissions()
  const settingsQuery = useQuery(siteSettingsQuery())
  const saveSettings = useSaveSiteSettings()
  const form = useForm<SiteSettingsValues>({ resolver: zodResolver(siteSettingsSchema), defaultValues: EMPTY })
  const announcement = useWatch({ control: form.control, name: "announcement" })

  useEffect(() => {
    if (settingsQuery.data) form.reset(settingsQuery.data)
  }, [settingsQuery.data, form])

  return (
    <>
      <PageHeader
        title="Site settings"
        description="What calnet.tech shows that may change without a redeploy. The page reads these each time it loads."
      />

      {settingsQuery.isError ? (
        <QueryErrorRow error={settingsQuery.error} onRetry={() => settingsQuery.refetch()} />
      ) : (
        <form onSubmit={form.handleSubmit((values) => saveSettings.mutate(values))} noValidate className="max-w-2xl">
          <Card>
            <CardHeader>
              <CardTitle>Website</CardTitle>
              <CardDescription>
                {settingsQuery.data
                  ? `Last changed ${formatRelativeTime(settingsQuery.data.updatedAt)}.`
                  : "Loading the current values…"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {settingsQuery.isPending ? (
                <div className="flex flex-col gap-4">
                  {Array.from({ length: 4 }, (_, index) => (
                    <Skeleton key={index} className="h-14 w-full" />
                  ))}
                </div>
              ) : (
                <fieldset disabled={!canEdit} className="contents">
                  <FieldGroup>
                    <TextField
                      control={form.control}
                      name="announcement"
                      label="Announcement banner (optional)"
                      description={`A short line shown at the top of every page, e.g. "Version 1.1 is out". Leave empty to hide it. ${announcement.length}/160`}
                    />
                    <div className="grid gap-5 sm:grid-cols-2">
                      <TextField control={form.control} name="contactEmail" label="General contact email" type="email" />
                      <TextField control={form.control} name="supportEmail" label="Support email" type="email" />
                    </div>
                    <TextField
                      control={form.control}
                      name="privacyEmail"
                      label="Privacy email"
                      type="email"
                      description="Shown on the privacy policy for data requests."
                    />
                  </FieldGroup>
                </fieldset>
              )}
            </CardContent>
            {canEdit ? (
              <CardFooter className="justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={!form.formState.isDirty || saveSettings.isPending}
                  onClick={() => settingsQuery.data && form.reset(settingsQuery.data)}
                >
                  Discard
                </Button>
                <Button type="submit" disabled={!form.formState.isDirty || saveSettings.isPending}>
                  {saveSettings.isPending ? <Spinner /> : null}
                  Save changes
                </Button>
              </CardFooter>
            ) : null}
          </Card>
        </form>
      )}
    </>
  )
}
