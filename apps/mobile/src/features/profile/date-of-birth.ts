import { MAX_AGE, MIN_AGE } from './profile-schema';

/** Where the calendar opens when nothing is chosen yet: a typical adult, not today's date. */
const DEFAULT_AGE = 25;

export type DateOfBirthFieldProps = {
  /** "YYYY-MM-DD", or "" when not chosen. */
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  error?: string;
};

function yearsAgo(years: number) {
  const date = new Date();
  date.setFullYear(date.getFullYear() - years);
  return date;
}

/** Latest and earliest selectable birth dates for the allowed age range. */
export function getDateOfBirthBounds() {
  return { maximumDate: yearsAgo(MIN_AGE), minimumDate: yearsAgo(MAX_AGE) };
}

export function getDefaultBirthDate() {
  return yearsAgo(DEFAULT_AGE);
}

/** Local calendar date to "YYYY-MM-DD" (avoids the UTC shift of toISOString). */
export function toIsoDate(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function fromIsoDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

/** "2001-03-15" -> "15 March 2001" */
export function formatBirthDate(value: string) {
  const date = fromIsoDate(value);
  return date
    ? date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
    : '';
}
