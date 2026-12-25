type LogLevel = "debug" | "info" | "warn" | "error"
type LogContext = Record<string, unknown>

const SENSITIVE_KEYS = ["password", "token", "secret", "apikey", "authorization", "cookie", "creditcard", "cvv", "ssn"]

function redact(context?: LogContext): LogContext | undefined {
  if (!context) return undefined
  const out: LogContext = {}
  for (const [key, value] of Object.entries(context)) {
    const isSensitive = SENSITIVE_KEYS.some((word) => key.toLowerCase().includes(word))
    out[key] = isSensitive ? "[REDACTED]" : value
  }
  return out
}

function emit(level: LogLevel, message: string, context?: LogContext) {
  const isProd = import.meta.env.PROD
  if (isProd && (level === "debug" || level === "info")) return

  const payload = {
    timestamp: new Date().toISOString(),
    level,
    service: "calnet-admin",
    message,
    ...(context ? { context: redact(context) } : {}),
  }

  if (level === "error") console.error(JSON.stringify(payload))
  else if (level === "warn") console.warn(JSON.stringify(payload))
  else console.log(JSON.stringify(payload))
}

export const logger = {
  debug: (message: string, context?: LogContext) => emit("debug", message, context),
  info: (message: string, context?: LogContext) => emit("info", message, context),
  warn: (message: string, context?: LogContext) => emit("warn", message, context),
  error: (message: string, context?: LogContext) => emit("error", message, context),
}