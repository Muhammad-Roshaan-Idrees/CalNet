/**
 * Deterministic pseudo-random numbers (mulberry32) so the fake data looks the
 * same on every reload, which keeps demos and screenshots stable.
 */
export function createSeededRandom(seed: number) {
  let state = seed

  function next() {
    state = (state + 0x6d2b79f5) | 0
    let value = Math.imul(state ^ (state >>> 15), 1 | state)
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296
  }

  return {
    next,
    integer(min: number, max: number) {
      return Math.floor(next() * (max - min + 1)) + min
    },
    pick<TItem>(items: readonly TItem[]): TItem {
      return items[Math.floor(next() * items.length)] as TItem
    },
  }
}

const MILLISECONDS_PER_DAY = 86_400_000

export function daysAgo(days: number, extraMinutes = 0) {
  return new Date(Date.now() - days * MILLISECONDS_PER_DAY - extraMinutes * 60_000).toISOString()
}
