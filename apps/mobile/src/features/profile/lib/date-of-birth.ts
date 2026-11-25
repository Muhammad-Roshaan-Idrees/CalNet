/** Age limits for CalNet accounts. */
export const MINIMUM_AGE = 13;
export const MAXIMUM_AGE = 100;
/** The wheel opens on today's day and month, this many years back. */
export const DEFAULT_AGE = 25;

export const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

export type DateParts = { year: number; month: number; day: number };

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/** Keeps the day valid when the month or year changes (31 Mar → Feb gives 28 or 29). */
export function clampDay(parts: DateParts): DateParts {
  return { ...parts, day: Math.min(parts.day, daysInMonth(parts.year, parts.month)) };
}

/** Years a person aged 13–100 can be born in, oldest first. */
export function birthYearRange(today: Date = new Date()): number[] {
  const newest = today.getFullYear() - MINIMUM_AGE;
  const oldest = today.getFullYear() - MAXIMUM_AGE;
  return Array.from({ length: newest - oldest + 1 }, (_, index) => oldest + index);
}

/** Today's day and month, `DEFAULT_AGE` years ago: a sensible place for the wheel to start. */
export function defaultBirthDate(today: Date = new Date()): DateParts {
  return clampDay({ year: today.getFullYear() - DEFAULT_AGE, month: today.getMonth() + 1, day: today.getDate() });
}

export function toIsoDate(parts: DateParts): string {
  return `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
}

export function fromIsoDate(iso: string | null | undefined): DateParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? '');
  if (!match) return null;
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

export function ageOn(parts: DateParts, today: Date = new Date()): number {
  let age = today.getFullYear() - parts.year;
  const month = today.getMonth() + 1;
  if (month < parts.month || (month === parts.month && today.getDate() < parts.day)) age -= 1;
  return age;
}

export function isAllowedAge(parts: DateParts, today: Date = new Date()): boolean {
  const age = ageOn(parts, today);
  return age >= MINIMUM_AGE && age <= MAXIMUM_AGE;
}

/** "12 April 1999" */
export function formatBirthDate(parts: DateParts): string {
  const longMonths = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${parts.day} ${longMonths[parts.month - 1]} ${parts.year}`;
}
