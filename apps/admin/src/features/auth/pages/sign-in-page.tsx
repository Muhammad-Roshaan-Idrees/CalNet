import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "@tanstack/react-query"
import { EyeIcon, EyeOffIcon, InfoIcon } from "lucide-react"
import { useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { Navigate, useNavigate, useSearchParams } from "react-router"

import { AppLoadingScreen } from "@/components/layout/app-loading-screen"
import { CalnetLogo } from "@/components/layout/calnet-logo"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { signIn } from "@/features/auth/api/auth-api"
import { useAuth } from "@/features/auth/auth-context"
import { signInSchema, type SignInInput } from "@/features/auth/auth-schema"
import { isSupabaseConfigured } from "@/lib/supabase"

/** Only same-site paths, so a crafted link can't send an admin elsewhere after sign-in. */
function safeNextPath(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/"
}

export function SignInPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const nextPath = safeNextPath(searchParams.get("next"))
  const { state, completeSignIn } = useAuth()
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const form = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  })
  const signInMutation = useMutation({
    mutationFn: signIn,
    onSuccess: (admin) => {
      completeSignIn(admin)
      navigate(nextPath, { replace: true })
    },
    onError: () => form.resetField("password"),
  })

  if (state.status === "loading") return <AppLoadingScreen />
  if (state.status === "ready") return <Navigate to={nextPath} replace />

  const notice = signInMutation.error?.message ?? state.notice

  return (
    <main className="relative flex min-h-svh items-center justify-center overflow-hidden bg-background p-4">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(40rem_28rem_at_85%_0%,color-mix(in_oklab,var(--chart-2)_16%,transparent),transparent_65%),radial-gradient(36rem_26rem_at_0%_100%,color-mix(in_oklab,var(--primary)_10%,transparent),transparent_65%)]"
      />
      <div className="relative flex w-full max-w-sm flex-col gap-6">
        <div className="flex items-center gap-2.5 self-center font-heading text-lg font-bold">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <CalnetLogo className="size-5 [--sidebar-primary:var(--primary)]" />
          </span>
          CalNet Admin
        </div>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl">Sign in</CardTitle>
            <CardDescription>For the CalNet team. Use your CalNet account.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit((values) => signInMutation.mutate(values))} noValidate>
              <FieldGroup>
                {!isSupabaseConfigured ? (
                  <Alert variant="destructive">
                    <InfoIcon />
                    <AlertDescription>
                      Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in apps/admin/.env, then restart.
                    </AlertDescription>
                  </Alert>
                ) : null}
                {notice ? (
                  <Alert variant="destructive" aria-live="polite">
                    <InfoIcon />
                    <AlertDescription>{notice}</AlertDescription>
                  </Alert>
                ) : null}
                <Controller
                  name="email"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="sign-in-email">Email</FieldLabel>
                      <Input
                        {...field}
                        id="sign-in-email"
                        type="email"
                        autoComplete="username"
                        placeholder="name@calnet.tech"
                        aria-invalid={fieldState.invalid}
                      />
                      {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                    </Field>
                  )}
                />
                <Controller
                  name="password"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="sign-in-password">Password</FieldLabel>
                      <InputGroup>
                        <InputGroupInput
                          {...field}
                          id="sign-in-password"
                          type={isPasswordVisible ? "text" : "password"}
                          autoComplete="current-password"
                          aria-invalid={fieldState.invalid}
                        />
                        <InputGroupAddon align="inline-end">
                          <InputGroupButton
                            size="icon-xs"
                            aria-label={isPasswordVisible ? "Hide password" : "Show password"}
                            onClick={() => setIsPasswordVisible((isVisible) => !isVisible)}
                          >
                            {isPasswordVisible ? <EyeOffIcon /> : <EyeIcon />}
                          </InputGroupButton>
                        </InputGroupAddon>
                      </InputGroup>
                      {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                    </Field>
                  )}
                />
                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={signInMutation.isPending || !isSupabaseConfigured}
                >
                  {signInMutation.isPending ? <Spinner /> : null}
                  Sign in
                </Button>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          Forgot your password? Reset it from the CalNet app's sign-in screen.
        </p>
      </div>
    </main>
  )
}
