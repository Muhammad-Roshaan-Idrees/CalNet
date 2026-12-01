type ErrorLike = { message?: unknown; code?: unknown; details?: unknown; status?: unknown; name?: unknown }

const PERMISSION_MESSAGE = "Your access level doesn't allow this. Ask a super admin if you need it."

/**
 * Turns anything Supabase throws into an Error with a message an admin can act on.
 * The database's own messages (from `raise exception` in 0005) are already written for
 * people, so they pass through; raw technical ones are replaced.
 */
export function toApiError(error: unknown): Error {
  const candidate = (typeof error === "object" && error !== null ? error : {}) as ErrorLike
  const message = typeof candidate.message === "string" ? candidate.message : ""
  const code = typeof candidate.code === "string" ? candidate.code : ""
  const lower = message.toLowerCase()

  if (lower.includes("failed to fetch") || lower.includes("network") || lower.includes("load failed")) {
    return new Error("Can't reach the server. Check your connection and try again.")
  }
  if (code === "23505" || lower.includes("duplicate key")) {
    if (lower.includes("name")) return new Error("Something with this name already exists.")
    if (lower.includes("version")) return new Error("A release with this version already exists.")
    return new Error(message.includes("already") ? message : "This already exists.")
  }
  if (code === "23514" || lower.includes("violates check constraint")) {
    return new Error("One of the values is outside the allowed range. Check the form and try again.")
  }
  if (lower.includes("row-level security") || lower.includes("permission denied")) {
    return new Error(PERMISSION_MESSAGE)
  }
  if (code === "PGRST202" || lower.includes("could not find the function")) {
    return new Error("The database is missing the admin functions. Run supabase/migrations/0005_admin_panel.sql.")
  }
  if (code === "42P01" || code === "PGRST205" || lower.includes("does not exist")) {
    return new Error("The database is missing admin tables. Run supabase/migrations/0005_admin_panel.sql.")
  }
  if (lower.includes("jwt expired") || lower.includes("invalid jwt")) {
    return new Error("Your session expired. Sign in again.")
  }
  if (message && code && /^(P0001|P0002|22023|42501|28000)$/.test(code)) {
    return new Error(message)
  }
  return new Error(message || "Something went wrong. Please try again.")
}

/** Unwraps a Supabase `{ data, error }` result, throwing a friendly error. */
export function unwrap<TData>(result: { data: TData; error: unknown }): TData {
  if (result.error) throw toApiError(result.error)
  return result.data
}
