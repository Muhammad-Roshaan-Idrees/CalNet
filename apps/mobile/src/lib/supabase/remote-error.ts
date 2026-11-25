/**
 * A failed call to Supabase, classified for the offline queue:
 * `retryable` = try again later (no connection, timeout, 5xx); otherwise the server said no
 * and `message` explains why (for example a value outside the allowed range).
 */
export class RemoteError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean,
    readonly code?: string,
  ) {
    super(message);
    this.name = 'RemoteError';
  }
}

type ErrorLike = { message?: unknown; code?: unknown; name?: unknown };

/** Codes our SQL functions raise with a user-facing message (see supabase/migrations/0004). */
const USER_FACING_CODES = new Set(['22023', '28000']);

export function toRemoteError(error: unknown, status?: number): RemoteError {
  if (error instanceof RemoteError) return error;
  const candidate = (typeof error === 'object' && error !== null ? error : {}) as ErrorLike;
  const message = typeof candidate.message === 'string' ? candidate.message : '';
  const code = typeof candidate.code === 'string' ? candidate.code : undefined;
  if (__DEV__) console.warn(`CalNet: Supabase request failed (${status ?? '?'}/${code ?? '-'}): ${message}`);

  if (isConnectionFailure(message, status)) {
    return new RemoteError('Saved on this phone. It will sync when you’re back online.', true, code);
  }
  if (status !== undefined && (status >= 500 || status === 408 || status === 429)) {
    return new RemoteError('CalNet’s server is busy. Your change will sync shortly.', true, code);
  }
  if (code && USER_FACING_CODES.has(code) && message) return new RemoteError(message, false, code);
  if (code === 'PGRST202' || code === '42883') {
    return new RemoteError('The server needs an update (run the latest SQL migration).', false, code);
  }
  if (code === '23514') return new RemoteError('One of the values is outside the allowed range.', false, code);
  return new RemoteError('Your change couldn’t be saved. Please try again.', false, code);
}

function isConnectionFailure(message: string, status?: number): boolean {
  if (status === 0) return true;
  const text = message.toLowerCase();
  return (
    text.includes('network request failed') ||
    text.includes('failed to fetch') ||
    text.includes('network error') ||
    text.includes('fetcherror') ||
    text.includes('load failed') ||
    text.includes('timed out')
  );
}
