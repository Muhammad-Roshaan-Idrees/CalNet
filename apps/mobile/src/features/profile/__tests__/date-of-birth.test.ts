import { describe, expect, it } from '@jest/globals';

import {
  ageOn,
  birthYearRange,
  clampDay,
  daysInMonth,
  defaultBirthDate,
  formatBirthDate,
  fromIsoDate,
  isAllowedAge,
  toIsoDate,
} from '../lib/date-of-birth';

const today = new Date(2026, 10, 26); // 26 Nov 2026

describe('date of birth helpers', () => {
  it('knows month lengths, including leap years', () => {
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2025, 2)).toBe(28);
    expect(daysInMonth(2025, 4)).toBe(30);
  });

  it('keeps the day valid when the month changes', () => {
    expect(clampDay({ year: 2025, month: 2, day: 31 })).toEqual({ year: 2025, month: 2, day: 28 });
  });

  it("opens on today's day and month, 25 years back", () => {
    expect(defaultBirthDate(today)).toEqual({ year: 2001, month: 11, day: 26 });
  });

  it('offers birth years for ages 13 to 100', () => {
    const years = birthYearRange(today);
    expect(years[0]).toBe(1926);
    expect(years[years.length - 1]).toBe(2013);
  });

  it('counts age by the birthday, not the year', () => {
    expect(ageOn({ year: 2000, month: 11, day: 26 }, today)).toBe(26);
    expect(ageOn({ year: 2000, month: 11, day: 27 }, today)).toBe(25);
  });

  it('enforces the age range', () => {
    expect(isAllowedAge({ year: 2013, month: 11, day: 26 }, today)).toBe(true);
    expect(isAllowedAge({ year: 2013, month: 11, day: 27 }, today)).toBe(false);
  });

  it('round-trips ISO dates and formats them', () => {
    expect(toIsoDate({ year: 1999, month: 4, day: 2 })).toBe('1999-04-02');
    expect(fromIsoDate('1999-04-02')).toEqual({ year: 1999, month: 4, day: 2 });
    expect(fromIsoDate('nope')).toBeNull();
    expect(formatBirthDate({ year: 1999, month: 4, day: 2 })).toBe('2 April 1999');
  });
});
