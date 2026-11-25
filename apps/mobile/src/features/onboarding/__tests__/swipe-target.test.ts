import { describe, expect, it } from '@jest/globals';

import { resolveSwipeTarget } from '../lib/swipe-target';

const LAST = 2;

describe('resolveSwipeTarget', () => {
  it('turns the page after a short drag (about a sixth of the screen)', () => {
    expect(resolveSwipeTarget(0, -0.2, 0, LAST)).toBe(1);
    expect(resolveSwipeTarget(1, 0.2, 0, LAST)).toBe(0);
  });

  it('stays put on a tiny drag', () => {
    expect(resolveSwipeTarget(1, -0.08, -100, LAST)).toBe(1);
  });

  it('turns the page on a quick flick, however short', () => {
    expect(resolveSwipeTarget(0, -0.03, -600, LAST)).toBe(1);
    expect(resolveSwipeTarget(2, 0.03, 600, LAST)).toBe(1);
  });

  it('never moves more than one page per swipe', () => {
    expect(resolveSwipeTarget(0, -0.9, -4000, LAST)).toBe(1);
  });

  it('clamps at the first and last page', () => {
    expect(resolveSwipeTarget(0, 0.5, 900, LAST)).toBe(0);
    expect(resolveSwipeTarget(LAST, -0.5, -900, LAST)).toBe(LAST);
  });
});
