/**
 * Geometry of the pill tab bar at any moment of a transition. `position` is the selected
 * tab as a float (1.4 = 40% of the way from tab 1 to tab 2), so tab widths, the sliding
 * pill and the labels all move together from one value.
 */
export type TabLayout = { lefts: number[]; widths: number[] };

/** How expanded tab `index` is (0 = icon only, 1 = icon + label). */
export function tabExpansion(position: number, index: number): number {
  'worklet';
  return Math.max(0, 1 - Math.abs(position - index));
}

/**
 * Lays tabs out like `justifyContent: 'space-between'` in a row `rowWidth` wide.
 * @param labelWidths extra width each tab gains when fully selected (label + gap)
 */
export function computeTabLayout(position: number, slot: number, labelWidths: readonly number[], rowWidth: number): TabLayout {
  'worklet';
  const count = labelWidths.length;
  const widths: number[] = [];
  let total = 0;
  for (let index = 0; index < count; index += 1) {
    const width = slot + tabExpansion(position, index) * labelWidths[index];
    widths.push(width);
    total += width;
  }
  const gap = count > 1 ? Math.max(0, (rowWidth - total) / (count - 1)) : 0;
  const lefts: number[] = [];
  let cursor = 0;
  for (let index = 0; index < count; index += 1) {
    lefts.push(cursor);
    cursor += widths[index] + gap;
  }
  return { lefts, widths };
}

/** Where the sliding pill sits: between the two tabs `position` falls between. */
export function pillFrame(layout: TabLayout, position: number): { left: number; width: number } {
  'worklet';
  const last = layout.widths.length - 1;
  const clamped = Math.min(Math.max(position, 0), last);
  const from = Math.floor(clamped);
  const to = Math.min(from + 1, last);
  const fraction = clamped - from;
  return {
    left: layout.lefts[from] + (layout.lefts[to] - layout.lefts[from]) * fraction,
    width: layout.widths[from] + (layout.widths[to] - layout.widths[from]) * fraction,
  };
}
