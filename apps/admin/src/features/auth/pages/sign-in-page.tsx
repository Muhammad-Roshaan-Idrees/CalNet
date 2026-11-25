import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "@tanstack/react-query"
import { EyeIcon, EyeOffIcon } from "lucide-react"
import { useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { useNavigate } from "react-router"

import { CalnetLogo } from "@/components/layout/calnet-logo"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { signInSchema, type SignInInput } from "@/features/auth/auth-schema"
import { simulateLatency } from "@/lib/mock-latency"

// TODO(supabase): replace with supabase.auth.signInWithPassword and check the admin role.
async function signIn(credentials: SignInInput) {
  await simulateLatency(600)
  return credentials.email
}

export function SignInPage() {
  const navigate = useNavigate()
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const form = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  })
  const signInMutation = useMutation({
    mutationFn: signIn,
    onSuccess: () => navigate("/", { replace: true }),
  })

  return (
    <main className="flex min-h-svh items-center justify-center bg-background p-4">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex items-center gap-2 self-center font-heading text-lg font-bold">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <CalnetLogo className="size-4.5 [--sidebar-primary:var(--primary)]" />
          </span>
          CalNet Admin
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Sign in</CardTitle>
            <CardDescription>Only invited admins can access this console.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit((values) => signInMutation.mutate(values))} noValidate>
              <FieldGroup>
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
                        placeholder="name@calnet.app"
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
                <Button type="submit" size="lg" className="w-full" disabled={signInMutation.isPending}>
                  {signInMutation.isPending ? <Spinner /> : null}
                  Sign in
                </Button>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          Demo build: any email and a 12+ character password will sign you in.
        </p>
      </div>
    </main>
  )
}
