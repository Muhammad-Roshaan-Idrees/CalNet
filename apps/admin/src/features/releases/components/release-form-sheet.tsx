import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "@tanstack/react-query"
import { UploadIcon } from "lucide-react"
import { useEffect, useRef } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { NumberField } from "@/components/form/number-field"
import { SwitchField } from "@/components/form/switch-field"
import { TextField } from "@/components/form/text-field"
import { Button } from "@/components/ui/button"
import { FieldDescription, FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Spinner } from "@/components/ui/spinner"
import { uploadApk } from "@/features/releases/api/releases-api"
import { useSaveRelease } from "@/features/releases/api/releases-queries"
import { releaseFormSchema, type Release, type ReleaseFormValues } from "@/features/releases/release-schema"

const FORM_ID = "release-form"

function today() {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

function emptyRelease(): ReleaseFormValues {
  return {
    version: "",
    releasedAt: today(),
    apkUrl: "",
    sizeMb: Number.NaN,
    minAndroid: "7.0",
    playStoreUrl: "",
    notes: "",
    isPublished: false,
  }
}

function toFormValues(release: Release): ReleaseFormValues {
  return {
    version: release.version,
    releasedAt: release.releasedAt,
    apkUrl: release.apkUrl ?? "",
    sizeMb: release.sizeMb ?? Number.NaN,
    minAndroid: release.minAndroid,
    playStoreUrl: release.playStoreUrl ?? "",
    notes: release.notes.join("\n"),
    isPublished: release.isPublished,
  }
}

type ReleaseFormSheetProps = {
  open: boolean
  release: Release | null
  readOnly: boolean
  onOpenChange: (open: boolean) => void
}

export function ReleaseFormSheet({ open, release, readOnly, onOpenChange }: ReleaseFormSheetProps) {
  const saveRelease = useSaveRelease()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const form = useForm<ReleaseFormValues>({ resolver: zodResolver(releaseFormSchema), defaultValues: emptyRelease() })
  const upload = useMutation({
    mutationFn: (file: File) => uploadApk(file, form.getValues("version")),
    onSuccess: ({ url, sizeMb }) => {
      form.setValue("apkUrl", url, { shouldValidate: true, shouldDirty: true })
      form.setValue("sizeMb", sizeMb, { shouldValidate: true, shouldDirty: true })
      toast.success("APK uploaded. Save the release to use it.")
    },
    onError: (error) => toast.error(error.message),
  })

  useEffect(() => {
    if (open) form.reset(release ? toFormValues(release) : emptyRelease())
  }, [open, release, form])

  function handleSubmit(values: ReleaseFormValues) {
    saveRelease.mutate({ releaseId: release?.id, values }, { onSuccess: () => onOpenChange(false) })
  }

  const title = readOnly ? `Version ${release?.version}` : release ? `Edit version ${release.version}` : "Add release"

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>
            {readOnly
              ? "You have view-only access."
              : "calnet.tech offers the newest published release on its download page, without a redeploy."}
          </SheetDescription>
        </SheetHeader>

        <form id={FORM_ID} className="px-4" onSubmit={form.handleSubmit(handleSubmit)} noValidate>
          <fieldset disabled={readOnly} className="contents">
            <FieldGroup>
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField control={form.control} name="version" label="Version" placeholder="1.0.0" inputMode="decimal" />
                <TextField control={form.control} name="releasedAt" label="Release date" type="date" />
              </div>

              <FieldSet>
                <FieldLegend>Android download</FieldLegend>
                <FieldDescription>Upload the .apk from your EAS build, or paste a link to where it's hosted.</FieldDescription>
                <FieldGroup className="gap-5">
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <TextField control={form.control} name="apkUrl" label="APK link" placeholder="https://…/calnet.apk" />
                    </div>
                    {readOnly ? null : (
                      <>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".apk,application/vnd.android.package-archive"
                          className="sr-only"
                          tabIndex={-1}
                          onChange={(event) => {
                            const file = event.target.files?.[0]
                            if (file) upload.mutate(file)
                            event.target.value = ""
                          }}
                        />
                        <Button type="button" variant="outline" disabled={upload.isPending} onClick={() => fileInputRef.current?.click()}>
                          {upload.isPending ? <Spinner data-icon="inline-start" /> : <UploadIcon data-icon="inline-start" />}
                          {upload.isPending ? "Uploading…" : "Upload APK"}
                        </Button>
                      </>
                    )}
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <NumberField control={form.control} name="sizeMb" label="Size (optional)" unit="MB" />
                    <TextField control={form.control} name="minAndroid" label="Lowest Android version" placeholder="7.0" />
                  </div>
                  <TextField
                    control={form.control}
                    name="playStoreUrl"
                    label="Google Play link (optional)"
                    placeholder="https://play.google.com/store/apps/details?id=…"
                  />
                </FieldGroup>
              </FieldSet>

              <TextField
                control={form.control}
                name="notes"
                label="What's new"
                description="One change per line. Shown on the download page."
                multiline
                rows={5}
              />

              <SwitchField
                control={form.control}
                name="isPublished"
                label="Published on calnet.tech"
                description="Off keeps it as a draft only admins can see."
              />
            </FieldGroup>
          </fieldset>
        </form>

        <SheetFooter>
          {readOnly ? null : (
            <Button type="submit" form={FORM_ID} disabled={saveRelease.isPending || upload.isPending}>
              {saveRelease.isPending ? <Spinner /> : null}
              {release ? "Save changes" : "Add release"}
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {readOnly ? "Close" : "Cancel"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
