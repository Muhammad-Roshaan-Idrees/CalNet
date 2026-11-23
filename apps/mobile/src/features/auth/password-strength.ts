import { PASSWORD_MIN_LENGTH } from './sign-up-schema';

export type PasswordStrength = {
  /** 0 = empty, 1 = below the minimum, 2 = acceptable, 3 = strong, 4 = very strong. */
  score: 0 | 1 | 2 | 3 | 4;
  /** Short status shown beside the meter. */
  label: string;
};

const STRONG_LENGTH = 16;

function countCharacterKinds(password: string) {
  return [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((pattern) => pattern.test(password)).length;
}

/**
 * Length matters most (NIST SP 800-63B), so the score is length-led, with variety as a bonus.
 * Below the minimum the label states the remaining distance, which keeps people going.
 */
export function getPasswordStrength(password: string): PasswordStrength {
  if (password.length === 0) {
    return { score: 0, label: `Use ${PASSWORD_MIN_LENGTH} or more characters` };
  }

  if (password.length < PASSWORD_MIN_LENGTH) {
    const remaining = PASSWORD_MIN_LENGTH - password.length;
    return { score: 1, label: `${remaining} more ${remaining === 1 ? 'character' : 'characters'}` };
  }

  const isLong = password.length >= STRONG_LENGTH;
  const isVaried = countCharacterKinds(password) >= 3;

  if (isLong && isVaried) return { score: 4, label: 'Very strong' };
  if (isLong || isVaried) return { score: 3, label: 'Strong' };
  return { score: 2, label: 'Good' };
}
