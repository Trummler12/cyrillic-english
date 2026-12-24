import { expect, test } from 'vitest';
import { newScript, type ScriptChoice } from '../../src/shared/catalog.ts';
import { huesOf } from '../../src/ui/tint-settings.ts';

const script = (hue?: number): ScriptChoice =>
  ({ ...newScript('cyrillic'), ...(hue === undefined ? {} : { tint: { hue, strength: 35 } }) });
const closest = (hues: number[]): number => Math.min(...hues.flatMap((a, i) => hues.slice(i + 1).map((b) => {
  const apart = Math.abs(a - b);
  return Math.min(apart, 360 - apart);
})));

test('suggested hues keep away from chosen ones and from each other', () => {
  const [, second, third] = huesOf([script(), script(), script()]);
  // The first script is removed after the others got their colours.
  for (const chosen of [second!, third!, 0, 30, 355]) {
    const hues = huesOf([script(chosen), script(), script()]);
    expect(hues[0]).toBe(chosen);
    expect(closest(hues)).toBeGreaterThanOrEqual(40);
    expect(closest(huesOf([script(), script(chosen), script()]))).toBeGreaterThanOrEqual(40);
  }
});

test('many scripts still get different hues', () => {
  expect(closest(huesOf(Array.from({ length: 15 }, () => script())))).toBeGreaterThan(5);
});
