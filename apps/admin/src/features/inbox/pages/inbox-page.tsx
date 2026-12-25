import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { toast } from "sonner"

import { PageHeader } from "@/components/layout/page-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { usePermissions } from "@/features/auth/auth-context"
import { formatRelativeTime } from "@/lib/format"
import { supabase } from "@/lib/supabase"

type ExpertApplicationRow = {
  id: string
  qualification: string
  years_experience: number
  specializations: string[] | null
  profession: string
  documents: string[] | null
  status: string
  submitted_at: string
  rejection_reason: string | null
}

type FeedbackRow = {
  id: string
  source: string | null
  category: string
  message: string
  email: string | null
  created_at: string
}

type WaitlistRow = {
  id: string
  email: string
  name: string | null
  interests: string[] | null
  wish: string | null
  created_at: string
}

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message
  if (typeof err === "object" && err !== null && "message" in err && typeof err.message === "string" && err.message) {
    return err.message
  }
  return fallback
}

export function InboxPage() {
  return (
    <>
      <PageHeader
        title="Inbox"
        description="Review expert applications, read app & website feedback, inspect the waitlist, and send announcements."
      />
      <Tabs defaultValue="experts" className="space-y-4">
        <TabsList>
          <TabsTrigger value="experts">Expert applications</TabsTrigger>
          <TabsTrigger value="feedback">Feedback</TabsTrigger>
          <TabsTrigger value="waitlist">Waitlist</TabsTrigger>
          <TabsTrigger value="announcements">Announcements</TabsTrigger>
        </TabsList>
        <TabsContent value="experts">
          <ExpertApplicationsTab />
        </TabsContent>
        <TabsContent value="feedback">
          <FeedbackTab />
        </TabsContent>
        <TabsContent value="waitlist">
          <WaitlistTab />
        </TabsContent>
        <TabsContent value="announcements">
          <AnnouncementsTab />
        </TabsContent>
      </Tabs>
    </>
  )
}

function ExpertApplicationsTab() {
  const { canEdit } = usePermissions()
  const queryClient = useQueryClient()
  const [reasons, setReasons] = useState<Record<string, string>>({})

  const { data: rows = [], isPending, isError, error } = useQuery<ExpertApplicationRow[]>({
    queryKey: ["admin", "expert_applications"],
    queryFn: async () => {
      const { data, error: queryError } = await supabase
        .from("expert_applications")
        .select("id, qualification, years_experience, specializations, profession, documents, status, submitted_at, rejection_reason")
        .order("submitted_at", { ascending: false })
        .limit(100)
      if (queryError) throw queryError
      return (data ?? []) as ExpertApplicationRow[]
    },
  })

  const review = useMutation({
    mutationFn: async (vars: { id: string; approve: boolean; reason?: string }) => {
      const { error: rpcError } = await supabase.rpc("admin_review_expert_application", {
        p_application_id: vars.id,
        p_approve: vars.approve,
        p_reason: vars.approve ? null : (vars.reason?.trim() || "Please re-submit with clearer documents."),
      })
      if (rpcError) throw rpcError
    },
    onSuccess: (_d, vars) => {
      toast.success(vars.approve ? "Application approved & user notified." : "Application rejected & user notified.")
      void queryClient.invalidateQueries({ queryKey: ["admin", "expert_applications"] })
    },
    onError: (err: unknown) => toast.error(getErrorMessage(err, "Could not review application.")),
  })

  const openDocument = async (path: string) => {
    const { data, error: urlError } = await supabase.storage.from("expert-documents").createSignedUrl(path, 120)
    if (urlError || !data?.signedUrl) {
      toast.error(urlError?.message ?? "Could not open document.")
      return
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer")
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Expert applications</CardTitle>
        <CardDescription>Approving or rejecting automatically notifies the applicant inside the mobile app.</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Qualification</TableHead>
              <TableHead>Profession</TableHead>
              <TableHead>Documents</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Submitted</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending ? (
              <TableRow>
                <TableCell colSpan={6} className="text-muted-foreground">Loading…</TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={6} className="text-destructive">
                  {getErrorMessage(error, "Could not load expert applications.")}
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-muted-foreground">No applications yet.</TableCell>
              </TableRow>
            ) : (
              rows.map((app) => (
                <TableRow key={app.id}>
                  <TableCell>
                    <div className="font-medium">{app.qualification}</div>
                    <div className="text-xs text-muted-foreground">
                      {app.years_experience} yrs · {(app.specializations ?? []).join(", ")}
                    </div>
                  </TableCell>
                  <TableCell className="capitalize">{app.profession}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {(app.documents ?? []).map((doc, idx) => (
                        <Button key={doc} size="sm" variant="outline" onClick={() => void openDocument(doc)}>
                          File {idx + 1}
                        </Button>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={app.status === "approved" ? "default" : app.status === "rejected" ? "destructive" : "secondary"}>
                      {app.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{formatRelativeTime(app.submitted_at)}</TableCell>
                  <TableCell className="text-right">
                    {app.status === "pending" && canEdit ? (
                      <div className="flex flex-col items-end gap-2">
                        <Input
                          placeholder="Rejection reason (if rejecting)"
                          value={reasons[app.id] ?? ""}
                          onChange={(e) => setReasons((prev) => ({ ...prev, [app.id]: e.target.value }))}
                          className="h-8 w-52 text-xs"
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            disabled={review.isPending}
                            onClick={() => review.mutate({ id: app.id, approve: true })}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={review.isPending}
                            onClick={() => review.mutate({ id: app.id, approve: false, reason: reasons[app.id] })}
                          >
                            Reject
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">{app.rejection_reason ?? "—"}</span>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

function FeedbackTab() {
  const { data: rows = [], isPending, isError, error } = useQuery<FeedbackRow[]>({
    queryKey: ["admin", "site_feedback"],
    queryFn: async () => {
      const { data, error: queryError } = await supabase
        .from("site_feedback")
        .select("id, source, category, message, email, created_at")
        .order("created_at", { ascending: false })
        .limit(100)
      if (queryError) throw queryError
      return (data ?? []) as FeedbackRow[]
    },
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Feedback</CardTitle>
        <CardDescription>Messages sent from the mobile app and website.</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Source</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Message</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Received</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending ? (
              <TableRow>
                <TableCell colSpan={5} className="text-muted-foreground">Loading…</TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={5} className="text-destructive">
                  {getErrorMessage(error, "Could not load feedback.")}
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-muted-foreground">No feedback yet.</TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <Badge variant={row.source === "app" ? "default" : "secondary"}>{row.source ?? "website"}</Badge>
                  </TableCell>
                  <TableCell className="capitalize">{row.category}</TableCell>
                  <TableCell className="max-w-md whitespace-normal">{row.message}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{row.email ?? "—"}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{formatRelativeTime(row.created_at)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

function WaitlistTab() {
  const { data: rows = [], isPending, isError, error } = useQuery<WaitlistRow[]>({
    queryKey: ["admin", "waitlist_signups"],
    queryFn: async () => {
      const { data, error: queryError } = await supabase
        .from("waitlist_signups")
        .select("id, email, name, interests, wish, created_at")
        .order("created_at", { ascending: false })
        .limit(200)
      if (queryError) throw queryError
      return (data ?? []) as WaitlistRow[]
    },
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Waitlist</CardTitle>
        <CardDescription>People who signed up on calnet.tech.</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Interests</TableHead>
              <TableHead>Wish</TableHead>
              <TableHead>Joined</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending ? (
              <TableRow>
                <TableCell colSpan={5} className="text-muted-foreground">Loading…</TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={5} className="text-destructive">
                  {getErrorMessage(error, "Could not load waitlist signups.")}
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-muted-foreground">No waitlist signups yet.</TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-medium">{row.email}</TableCell>
                  <TableCell>{row.name ?? "—"}</TableCell>
                  <TableCell className="text-xs">{(row.interests ?? []).join(", ") || "—"}</TableCell>
                  <TableCell className="max-w-xs whitespace-normal text-xs">{row.wish ?? "—"}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{formatRelativeTime(row.created_at)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

function AnnouncementsTab() {
  const { canEdit } = usePermissions()
  const [title, setTitle] = useState("")
  const [body, setBody] = useState("")
  const [link, setLink] = useState("/nutrition")

  const send = useMutation({
    mutationFn: async () => {
      const { data, error: rpcError } = await supabase.rpc("admin_send_announcement", {
        p_title: title.trim(),
        p_body: body.trim(),
        p_link: link.trim() || null,
      })
      if (rpcError) throw rpcError
      return data as number
    },
    onSuccess: (count) => {
      toast.success(`Sent to ${count} opted-in user${count === 1 ? "" : "s"}.`)
      setTitle("")
      setBody("")
    },
    onError: (err: unknown) => toast.error(getErrorMessage(err, "Could not send announcement.")),
  })

  return (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle>Send announcement</CardTitle>
        <CardDescription>Delivers an in-app notification to every verified user who opted in to announcements.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="ann-title">Title</Label>
          <Input id="ann-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="CalNet 1.0 is live!" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ann-body">Message</Label>
          <Textarea id="ann-body" value={body} onChange={(e) => setBody(e.target.value)} maxLength={500} placeholder="Try meal planning and workout tracking today." />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ann-link">In-app screen link (optional)</Label>
          <Input id="ann-link" value={link} onChange={(e) => setLink(e.target.value)} placeholder="/nutrition" />
        </div>
        <Button disabled={!canEdit || send.isPending || title.trim().length < 3} onClick={() => send.mutate()}>
          {send.isPending ? "Sending…" : "Send announcement"}
        </Button>
      </CardContent>
    </Card>
  )
}