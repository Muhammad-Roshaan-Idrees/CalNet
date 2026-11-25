import { PASSWORD_MIN_LENGTH } from '../auth-schema';

export type PasswordStrength = 'empty' | 'weak' | 'fair' | 'strong';

export type PasswordCheck = { label: string; isMet: boolean };

export function getPasswordChecks(password: string): PasswordCheck[] {
  return [
    { label: `${PASSWORD_MIN_LENGTH}+ characters`, isMet: password.length >= PASSWORD_MIN_LENGTH },
    { label: 'Upper and lower case', isMet: /[a-z]/.test(password) && /[A-Z]/.test(password) },
    { label: 'A number or symbol', isMet: /[\d\W_]/.test(password) },
  ];
}

export function getPasswordStrength(password: string): PasswordStrength {
  if (password.length === 0) return 'empty';
  const metCount = getPasswordChecks(password).filter((check) => check.isMet).length;
  if (password.length < PASSWORD_MIN_LENGTH || metCount <= 1) return 'weak';
  return metCount === 2 ? 'fair' : 'strong';
}
