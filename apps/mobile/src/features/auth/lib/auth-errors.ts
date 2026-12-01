import { AuthError, type AuthErrorCode } from '../auth-types';

/** Short, calm messages. One sentence each; no jargon, no blame. */
export const AUTH_MESSAGES: Record<AuthErrorCode, string> = {
  'invalid-credentials': 'Incorrect email or password.',
  'email-not-confirmed': 'Verify your email to continue.',
  'email-in-use': 'An account with this email already exists.',
  'weak-password': 'Choose a stronger password.',
  'same-password': 'Your new password must be different.',
  'wrong-current-password': 'Your current password is incorrect.',
  'invalid-code': 'That code is incorrect or has expired.',
  'rate-limited': 'Too many attempts. Please wait a moment.',
  locked: 'Too many failed attempts. Try again later.',
  suspended: 'This account has been suspended. Contact support@calnet.tech for help.',
  offline: 'You’re offline. Check your connection.',
  'email-send-failed': 'We couldn’t send the email. Please try again shortly.',
  'email-not-authorized': 'We can’t send codes to this email yet.',
  'server-error': 'CalNet’s server had a problem. Please try again.',
  'not-configured': 'CalNet can’t reach its server. Please update the app.',
  unknown: 'Something went wrong. Please try again.',
};

const CODE_MAP: Record<string, AuthErrorCode> = {
  invalid_credentials: 'invalid-credentials',
  email_not_confirmed: 'email-not-confirmed',
  user_already_exists: 'email-in-use',
  email_exists: 'email-in-use',
  identity_already_exists: 'email-in-use',
  weak_password: 'weak-password',
  same_password: 'same-password',
  otp_expired: 'invalid-code',
  over_email_send_rate_limit: 'rate-limited',
  over_request_rate_limit: 'rate-limited',
  over_sms_send_rate_limit: 'rate-limited',
  user_banned: 'suspended',
  email_address_not_authorized: 'email-not-authorized',
};

type ErrorLike = { name?: unknown; code?: unknown; status?: unknown; message?: unknown };

/** Turns anything thrown by Supabase (or fetch) into an `AuthError` with a friendly message. */
export function toAuthError(error: unknown): AuthError {
  if (error instanceof AuthError) return error;
  const candidate = (typeof error === 'object' && error !== null ? error : {}) as ErrorLike;
  const name = typeof candidate.name === 'string' ? candidate.name : '';
  const message = typeof candidate.message === 'string' ? candidate.message : '';
  const code = typeof candidate.code === 'string' ? candidate.code : '';

  const status = typeof candidate.status === 'number' ? candidate.status : undefined;

  // Supabase reports server failures (HTTP 5xx) with the same error type as a lost
  // connection, so the status decides: only a request that never got an answer is "offline".
  if (status !== undefined && status >= 500) return serverError(message, status);
  if (isNetworkFailure(name, message, status)) return new AuthError(AUTH_MESSAGES.offline, 'offline');

  const mapped = CODE_MAP[code] ?? mapLegacyMessage(message);
  if (mapped === 'rate-limited') {
    const waitSeconds = parseWaitSeconds(message);
    const retryAt = waitSeconds ? Date.now() + waitSeconds * 1000 : undefined;
    const text = waitSeconds ? `Please wait ${waitSeconds} seconds and try again.` : AUTH_MESSAGES['rate-limited'];
    return new AuthError(text, 'rate-limited', retryAt);
  }
  if (mapped) return new AuthError(AUTH_MESSAGES[mapped], mapped);
  return new AuthError(AUTH_MESSAGES.unknown, 'unknown');
}

/** Older Supabase servers answer without a `code`; fall back to the message text. */
function mapLegacyMessage(message: string): AuthErrorCode | undefined {
  const text = message.toLowerCase();
  if (text.includes('invalid login credentials')) return 'invalid-credentials';
  if (text.includes('email not confirmed')) return 'email-not-confirmed';
  if (text.includes('already registered')) return 'email-in-use';
  if (text.includes('token has expired') || text.includes('otp') || text.includes('invalid token')) return 'invalid-code';
  if (text.includes('should be different')) return 'same-password';
  if (text.includes('banned')) return 'suspended';
  if (text.includes('rate limit') || text.includes('security purposes')) return 'rate-limited';
  return undefined;
}

/** A 5xx from Supabase, named by what failed so the user (and the logs) know what happened. */
function serverError(message: string, status: number): AuthError {
  if (__DEV__) console.warn(`CalNet: Supabase answered ${status}: ${message}`);
  const text = message.toLowerCase();
  if (text.includes('sending') && text.includes('email')) {
    return new AuthError(AUTH_MESSAGES['email-send-failed'], 'email-send-failed');
  }
  return new AuthError(AUTH_MESSAGES['server-error'], 'server-error');
}

function isNetworkFailure(name: string, message: string, status: number | undefined): boolean {
  if (name === 'AuthRetryableFetchError' && (status === 0 || status === undefined)) return true;
  const text = message.toLowerCase();
  return text.includes('network request failed') || text.includes('failed to fetch') || text.includes('network error');
}

/** "For security purposes, you can only request this after 42 seconds." → 42 */
export function parseWaitSeconds(message: string): number | undefined {
  const match = /after (\d+) seconds?/i.exec(message);
  return match ? Number(match[1]) : undefined;
}

/** "Try again in 12 minutes." for a lock ending at `lockedUntil`. */
export function formatLockMessage(lockedUntil: number, now: number = Date.now()): string {
  const minutes = Math.max(1, Math.ceil((lockedUntil - now) / 60000));
  return `Too many failed attempts. Try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`;
}
