/** Whole-number share, 0 when there is nothing to divide by. */
export function percent(part: number, whole: number) {
  return whole === 0 ? 0 : Math.round((part / whole) * 100)
}
