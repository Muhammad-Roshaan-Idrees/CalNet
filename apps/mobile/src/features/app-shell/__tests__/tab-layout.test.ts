import { describe, expect, it } from '@jest/globals';

import { computeTabLayout, pillFrame, tabExpansion } from '../lib/tab-layout';

const SLOT = 52;
const LABELS = [50, 80, 60, 60];
const ROW = 340;

describe('tab layout', () => {
  it('fully expands only the selected tab', () => {
    expect([0, 1, 2, 3].map((index) => tabExpansion(1, index))).toEqual([0, 1, 0, 0]);
  });

  it('shares the expansion between two tabs mid-transition', () => {
    expect(tabExpansion(1.25, 1)).toBeCloseTo(0.75);
    expect(tabExpansion(1.25, 2)).toBeCloseTo(0.25);
  });

  it('lays tabs out edge to edge like space-between', () => {
    const { lefts, widths } = computeTabLayout(0, SLOT, LABELS, ROW);
    expect(widths).toEqual([102, 52, 52, 52]);
    expect(lefts[0]).toBe(0);
    expect(lefts[3] + widths[3]).toBeCloseTo(ROW);
  });

  it('puts the pill exactly on the selected tab when settled', () => {
    const layout = computeTabLayout(2, SLOT, LABELS, ROW);
    expect(pillFrame(layout, 2)).toEqual({ left: layout.lefts[2], width: layout.widths[2] });
  });

  it('slides the pill smoothly between tabs', () => {
    const start = pillFrame(computeTabLayout(0, SLOT, LABELS, ROW), 0);
    const middle = pillFrame(computeTabLayout(1.5, SLOT, LABELS, ROW), 1.5);
    const end = pillFrame(computeTabLayout(3, SLOT, LABELS, ROW), 3);
    expect(middle.left).toBeGreaterThan(start.left);
    expect(middle.left).toBeLessThan(end.left);
  });
});
