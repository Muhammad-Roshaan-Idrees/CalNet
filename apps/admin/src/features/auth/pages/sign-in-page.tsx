import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "@tanstack/react-query"
import {
  ArrowRightIcon,
  EyeIcon,
  EyeOffIcon,
  InfoIcon,
  LockIcon,
  MailIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { Navigate, useNavigate, useSearchParams } from "react-router"

import { AppLoadingScreen } from "@/components/layout/app-loading-screen"
import { CalnetLogo } from "@/components/layout/calnet-logo"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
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

function CalnetAtmosphere() {
  const layerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const el = layerRef.current
    if (!el) return
    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    if (prefersReduced) return

    let targetX = 0
    let targetY = 0
    let currentX = 0
    let currentY = 0
    let rafId = 0

    const onMove = (event: globalThis.MouseEvent) => {
      targetX = (event.clientX / window.innerWidth - 0.5) * 12
      targetY = (event.clientY / window.innerHeight - 0.5) * 8
    }

    const tick = () => {
      currentX += (targetX - currentX) * 0.05
      currentY += (targetY - currentY) * 0.05
      el.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0)`
      rafId = requestAnimationFrame(tick)
    }

    window.addEventListener("mousemove", onMove, { passive: true })
    rafId = requestAnimationFrame(tick)

    return () => {
      window.removeEventListener("mousemove", onMove)
      cancelAnimationFrame(rafId)
    }
  }, [])

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Airy CalNet daylight wash */}
      <div className="absolute inset-0 bg-linear-to-b from-[#DCEFEA] via-[#EEF6F5] to-[#E3EFED]" />

      {/* Soft drifting mist blobs */}
      <div className="calnet-mist-a absolute -left-24 top-1/4 size-96 rounded-full bg-[#1D7A68]/20 blur-3xl" />
      <div className="calnet-mist-b absolute -right-20 bottom-10 size-105 rounded-full bg-[#45C4A5]/20 blur-3xl" />

      {/* Ebolt-style concentric orbital arcs with subtle pointer drift */}
      <div ref={layerRef} className="absolute inset-0 will-change-transform">
        <svg
          className="size-full"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          <circle cx="720" cy="470" r="360" stroke="white" strokeOpacity="0.65" strokeWidth="1.25" />
          <circle cx="720" cy="470" r="560" stroke="white" strokeOpacity="0.5" strokeWidth="1.25" />
          <circle cx="720" cy="470" r="780" stroke="white" strokeOpacity="0.35" strokeWidth="1.25" />
        </svg>
      </div>

      {/* Bottom cloud-like fade */}
      <div className="absolute inset-x-0 bottom-0 h-64 bg-linear-to-t from-white/70 via-white/25 to-transparent" />
    </div>
  )
}

export function SignInPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const nextPath = safeNextPath(searchParams.get("next"))
  const { state, completeSignIn } = useAuth()
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const [shakeCount, setShakeCount] = useState(0)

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
    onError: () => {
      setShakeCount((c) => c + 1)
      form.resetField("password")
    },
  })

  if (state.status === "loading") return <AppLoadingScreen />
  if (state.status === "ready") return <Navigate to={nextPath} replace />

  const notice = signInMutation.error?.message ?? state.notice

  return (
    <main className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-4 py-10 font-sans text-slate-900">
      <style>{`
        @keyframes calnet-rise {
          from { opacity: 0; transform: translate3d(0, 14px, 0) scale(0.99); }
          to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
        }
        @keyframes calnet-shake {
          0%, 100% { transform: translate3d(0, 0, 0); }
          25% { transform: translate3d(-4px, 0, 0); }
          50% { transform: translate3d(4px, 0, 0); }
          75% { transform: translate3d(-2px, 0, 0); }
        }
        @keyframes calnet-mist-a {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(24px, -18px, 0) scale(1.06); }
        }
        @keyframes calnet-mist-b {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(-22px, 14px, 0) scale(1.05); }
        }
        @media (prefers-reduced-motion: no-preference) {
          .calnet-enter-1 { animation: calnet-rise 560ms cubic-bezier(0.16, 1, 0.3, 1) both; }
          .calnet-enter-2 { animation: calnet-rise 620ms cubic-bezier(0.16, 1, 0.3, 1) 90ms both; }
          .calnet-enter-3 { animation: calnet-rise 620ms cubic-bezier(0.16, 1, 0.3, 1) 180ms both; }
          .calnet-shake   { animation: calnet-shake 300ms cubic-bezier(0.36, 0.07, 0.19, 0.97) both; }
          .calnet-mist-a  { animation: calnet-mist-a 16s ease-in-out infinite; }
          .calnet-mist-b  { animation: calnet-mist-b 20s ease-in-out infinite; }
        }
      `}</style>

      <CalnetAtmosphere />

      {/* Top Bar Brand */}
      <header className="calnet-enter-1 absolute inset-x-0 top-0 z-10 flex items-center justify-between px-6 py-5 sm:px-10">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-[#062622] text-white shadow-sm">
            <CalnetLogo className="size-5 [--sidebar-primary:#FFFFFF]" />
          </span>
          <div className="leading-tight">
            <p className="text-sm font-bold tracking-tight text-slate-900">CalNet Admin</p>
            <p className="text-[11px] text-slate-500">Operations console</p>
          </div>
        </div>

        <span className="hidden items-center gap-1.5 rounded-full border border-white/80 bg-white/65 px-3 py-1 text-xs font-medium text-[#0B3D35] shadow-xs backdrop-blur-md sm:inline-flex">
          <ShieldCheckIcon className="size-3.5 text-[#137A43]" />
          Protected team access
        </span>
      </header>

      {/* Centered Auth Card */}
      <div
        key={shakeCount}
        className={`calnet-enter-2 relative z-10 w-full max-w-95 ${
          shakeCount > 0 ? "calnet-shake" : ""
        }`}
      >
        <div className="relative overflow-hidden rounded-[28px] border border-white/90 bg-white/85 p-7 shadow-[0_24px_70px_-18px_rgba(6,38,34,0.22),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-2xl sm:p-8">
          {/* Subtle top inner glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-linear-to-b from-[#BFE7DC]/35 to-transparent"
          />

          <div className="relative flex flex-col items-center text-center">
            {/* Top Icon Tile */}
            <div className="mb-4 flex size-12 items-center justify-center rounded-2xl border border-white bg-white text-[#0B3D35] shadow-[0_8px_20px_-6px_rgba(6,38,34,0.18)]">
              <ArrowRightIcon className="size-5" strokeWidth={2.2} />
            </div>

            <h1 className="text-[22px] font-bold tracking-tight text-slate-900">
              Sign in to CalNet Admin
            </h1>
            <p className="mt-1.5 max-w-72 text-sm leading-relaxed text-slate-500">
              Manage South Asian food entries, exercise demos, expert applications, and releases.
            </p>
          </div>

          <form
            onSubmit={form.handleSubmit((values) => signInMutation.mutate(values))}
            noValidate
            className="relative mt-6"
          >
            <FieldGroup className="gap-3.5">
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
                  <Field data-invalid={fieldState.invalid} className="group/field text-left">
                    <FieldLabel htmlFor="sign-in-email" className="sr-only">
                      Work email
                    </FieldLabel>
                    <InputGroup className="h-11 rounded-xl border-transparent bg-slate-100/90 transition-[border-color,box-shadow,background-color] duration-200 focus-within:border-[#137A43]/45 focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(19,122,67,0.12)]">
                      <InputGroupAddon align="inline-start" className="pl-3.5 text-slate-400 transition-colors group-focus-within/field:text-[#137A43]">
                        <MailIcon className="size-4" />
                      </InputGroupAddon>
                      <InputGroupInput
                        {...field}
                        id="sign-in-email"
                        type="email"
                        autoComplete="username"
                        placeholder="Email"
                        aria-invalid={fieldState.invalid}
                        className="px-2.5 text-sm text-slate-900 placeholder:text-slate-400"
                      />
                    </InputGroup>
                    {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                  </Field>
                )}
              />

              <Controller
                name="password"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid} className="group/field text-left">
                    <FieldLabel htmlFor="sign-in-password" className="sr-only">
                      Password
                    </FieldLabel>
                    <InputGroup className="h-11 rounded-xl border-transparent bg-slate-100/90 transition-[border-color,box-shadow,background-color] duration-200 focus-within:border-[#137A43]/45 focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(19,122,67,0.12)]">
                      <InputGroupAddon align="inline-start" className="pl-3.5 text-slate-400 transition-colors group-focus-within/field:text-[#137A43]">
                        <LockIcon className="size-4" />
                      </InputGroupAddon>
                      <InputGroupInput
                        {...field}
                        id="sign-in-password"
                        type={isPasswordVisible ? "text" : "password"}
                        autoComplete="current-password"
                        placeholder="Password"
                        aria-invalid={fieldState.invalid}
                        className="px-2.5 text-sm text-slate-900 placeholder:text-slate-400"
                      />
                      <InputGroupAddon align="inline-end" className="pr-2">
                        <InputGroupButton
                          size="icon-xs"
                          aria-label={isPasswordVisible ? "Hide password" : "Show password"}
                          onClick={() => setIsPasswordVisible((v) => !v)}
                          className="text-slate-400 transition-colors duration-150 hover:bg-slate-200/70 hover:text-slate-700"
                        >
                          {isPasswordVisible ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
                        </InputGroupButton>
                      </InputGroupAddon>
                    </InputGroup>
                    {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                  </Field>
                )}
              />

              <Button
                type="submit"
                className="group/btn mt-1 h-11 w-full cursor-pointer rounded-xl bg-[#0B3D35] text-sm font-semibold text-white shadow-[0_10px_24px_-8px_rgba(11,61,53,0.55)] transition-all duration-200 hover:bg-[#072B25] active:scale-[0.992] active:bg-[#051F1B] disabled:opacity-60"
                disabled={signInMutation.isPending || !isSupabaseConfigured}
              >
                {signInMutation.isPending ? <Spinner className="mr-2 size-4" /> : null}
                {signInMutation.isPending ? "Signing in…" : "Sign in"}
                {!signInMutation.isPending ? (
                  <ArrowRightIcon className="ml-1.5 size-4 transition-transform duration-200 group-hover/btn:translate-x-0.5" />
                ) : null}
              </Button>

              {/* Intentional UX note: intercepts "Forgot password?" expectation */}
              <div
                role="note"
                className="flex items-center gap-2.5 rounded-xl border border-[#0B3D35]/12 bg-[#0B3D35]/[0.045] px-3 py-2.5 text-left transition-colors duration-200 hover:border-[#0B3D35]/20"
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white text-[#0B3D35] shadow-[0_2px_6px_rgba(6,38,34,0.08)]">
                  <SmartphoneIcon className="size-3.5" />
                </span>
                <p className="text-[12px] leading-snug text-slate-600">
                  <span className="font-semibold text-[#072B25]">Forgot your password?</span>{" "}
                  Reset it from the CalNet mobile app.
                </p>
              </div>
            </FieldGroup>
          </form>
        </div>
      </div>
    </main>
  )
}