/**
 * Simulates network latency for the in-memory mock API so loading states are
 * visible during demos. Remove once the feature APIs call Supabase.
 */
const DEFAULT_LATENCY_MS = 350

export function simulateLatency(milliseconds = DEFAULT_LATENCY_MS) {
  return new Promise<void>((resolve) => setTimeout(resolve, milliseconds))
}

export function createId(prefix: string) {
  return `${prefix}_${crypto.randomUUID().slice(0, 8)}`
}
