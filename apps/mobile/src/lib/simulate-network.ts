/**
 * Stand-in latency for the in-memory mock APIs, so loading states are visible in the demo.
 * Removed when each `*-api.ts` module is wired to Supabase / the Express API.
 */
export function simulateNetwork(milliseconds = 700): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
