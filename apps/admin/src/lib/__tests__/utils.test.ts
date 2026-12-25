import { describe, expect, it } from 'vitest';

import { toCsv } from '../csv';
import { ilikePattern, pageRange } from '../pagination';
import { percent } from '../percent';
import { slugify } from '../slug';

describe('percent', () => {
  it('returns 0 when whole is 0', () => {
    expect(percent(5, 0)).toBe(0);
  });
  it('rounds whole-number percentages', () => {
    expect(percent(1, 3)).toBe(33);
    expect(percent(2, 3)).toBe(67);
  });
});

describe('slugify', () => {
  it('normalizes food names to database slugs', () => {
    expect(slugify('Chicken Karahi (home)')).toBe('chicken-karahi-home');
  });
  it('strips diacritics and trims edges', () => {
    expect(slugify('  Café & Tea!  ')).toBe('cafe-tea');
  });
});

describe('pagination', () => {
  it('computes 1-based Supabase range bounds', () => {
    expect(pageRange(1, 10)).toEqual([0, 9]);
    expect(pageRange(3, 10)).toEqual([20, 29]);
    expect(pageRange(0, 10)).toEqual([0, 9]);
  });
  it('sanitizes ilike search patterns', () => {
    expect(ilikePattern('  daal, (100%)  ')).toBe('*daal 100*');
  });
});

describe('toCsv', () => {
  it('escapes formula injection and commas', () => {
    const csv = toCsv(
      [{ name: '=SUM(A1:A2)', note: 'a, "b"' }],
      [
        { header: 'Name', value: (r) => r.name },
        { header: 'Note', value: (r) => r.note },
      ],
    );
    expect(csv).toBe('Name,Note\r\n\'=SUM(A1:A2),"a, ""b"""');
  });
});
