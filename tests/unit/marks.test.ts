import { describe, expect, it } from 'vitest';
import { evenPoint, groupMarks } from '../../src/ui/marks.ts';

describe('the point of equal shares', () => {
  const even = (own: (min: number) => number, other: (min: number) => number) => evenPoint(own, other, 70, 95);

  it('is where the difference is smallest', () => {
    expect(even((min) => (100 - min) / 50, () => 0.396)).toBe(80);
  });
  it('does not exist where one side always has more', () => {
    expect(even(() => 0.6, () => 0.5)).toBeNull();
    expect(even(() => 0.4, () => 0.5)).toBeNull();
  });
  it('does not exist where the shares jump past each other', () => {
    expect(even((min) => (min < 80 ? 0.5 : 0.3), () => 0.4)).toBeNull();
  });
  it('exists for a side that always stays slightly behind', () => {
    expect(even((min) => (100 - min) / 100, () => 0.31)).toBe(70);
  });
  it('does not exist where hardly any words are left', () => {
    expect(even((min) => (min < 80 ? 0.5 : 0.001), () => 0.002)).toBeNull();
  });
  it('stays near where the slider hardly changes anything over a long way', () => {
    // German in Russian Cyrillic gets 98 to 100 % of the words anywhere up to 86, and French may get slightly more or less.
    const german = (min: number) => (min <= 86 ? 1 - (min - 70) * 0.00125 : 0.98 - (min - 86) * 0.07);
    const points = [1, 0.998, 0.99, 0.98, 0.97, 0.95].map((share) => even(german, () => share)!);
    expect(Math.min(...points)).toBeGreaterThanOrEqual(77);
    expect(points).toEqual(points.toSorted((a, b) => a - b));
  });
  it('is the highest of points that are practically as good', () => {
    expect(even((min) => (min < 90 ? 0.5 : 0.1), () => 0.5)).toBe(89);
  });
});

describe('marks at the same place', () => {
  const mark = (name: string, hue?: number) => ({ name, at: 80, hue });
  const partsOf = (...marks: ReturnType<typeof mark>[]) => groupMarks(marks)[0]!.parts;

  it('become one with a part for each', () => {
    expect(groupMarks([mark('Kana', 20), { name: 'German', at: 85 }, mark('French'), mark('Greek', 200)])).toEqual([
      { at: 80, names: ['Kana', 'French', 'Greek'], parts: [20, 200, null] },
      { at: 85, names: ['German'], parts: [null] },
    ]);
  });
  it('leave out plain parts first when there are more than four', () => {
    const plain = ['a', 'b', 'c', 'd', 'e'].map((name) => mark(name));
    expect(partsOf(...plain)).toEqual([null, null, null, null]);
    expect(partsOf(...plain, mark('Kana', 20), mark('Greek', 200))).toEqual([null, 20, 200, null]);
  });
  it('keep parts of the same colour apart where possible', () => {
    expect(partsOf(mark('a'), mark('b'), mark('Kana', 20))).toEqual([null, 20, null]);
    expect(partsOf(mark('Kana 1', 20), mark('Kana 2', 20), mark('a'))).toEqual([20, null, 20]);
    expect(partsOf(mark('Kana 1', 20), mark('Kana 2', 20), mark('a'), mark('b'))).toEqual([20, null, 20, null]);
    expect(partsOf(mark('a'), mark('b'), mark('c'), mark('Kana', 20))).toEqual([null, 20, null, null]);
  });
  it('show every colour, and that there is something without one', () => {
    const colours = [10, 80, 150, 220, 290].map((hue) => mark(String(hue), hue));
    expect(partsOf(...colours)).toEqual([10, 80, 150, 220, 290]);
    expect(partsOf(mark('a'), mark('b'), ...colours)).toEqual([10, 80, 150, 220, 290, null]);
  });
});
