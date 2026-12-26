import { describe, expect, it } from '@jest/globals';

import { getPasswordChecks, getPasswordStrength } from '../lib/password-strength';

describe('password-strength', () => {
  it('returns empty for blank password', () => {
    expect(getPasswordStrength('')).toBe('empty');
  });

  it('rates short passwords as weak even with mixed characters', () => {
    expect(getPasswordStrength('Aa1!')).toBe('weak');
  });

  it('rates fair and strong passwords accurately', () => {
    expect(getPasswordStrength('abcdefghij')).toBe('weak');
    expect(getPasswordStrength('Abcdefgh')).toBe('fair');
    expect(getPasswordStrength('Abcdefg1')).toBe('strong');
    expect(getPasswordChecks('Abcdefg1').every((c) => c.isMet)).toBe(true);
  });
});
