import type { Transliterator } from './transliterate.ts';

/**
 * Words that stand for running text of a dialect. Every word carries its match with
 * every script, so the overlap between scripts needs no table of its own: it follows
 * from going through the words, for any number of scripts in any order.
 */
export interface Sample {
  /** Share of running text that each word stands for. */
  weights: readonly number[];
  ipa: readonly string[];
}

/** A script in the user's order, with its match for each word of a sample, from 0 to 1. */
export interface Layer {
  matches: readonly number[];
  /** Lowest match, in percent, at which it takes a word. */
  min: number;
}

export function parseSample(tsv: string): Sample {
  const rows = tsv.trim().split('\n').map((line) => line.split('\t'));
  return { ipa: rows.map(([, ipa]) => ipa!), weights: rows.map(([, , weight]) => Number(weight)) };
}

export const matchesOf = (sample: Pick<Sample, 'ipa'>, transliterate: Transliterator): number[] =>
  sample.ipa.map((ipa) => transliterate(ipa)?.match ?? 0);

/** The share of words, from 0 to 1, that each script gets. A word goes to the first one that matches well enough. */
export function shares(weights: readonly number[], layers: readonly Layer[]): number[] {
  const taken = layers.map(() => 0);
  let total = 0;
  weights.forEach((weight, word) => {
    total += weight;
    const first = layers.findIndex(({ matches, min }) => matches[word]! >= min / 100);
    if (first >= 0) taken[first]! += weight;
  });
  return taken.map((weight) => weight / total);
}

/** Shares further apart than this, or smaller than this, are not worth calling even. */
const CLOSE = 0.02;
const NOTABLE = 0.01;

/**
 * The minimum match at which a script would get as many words as something else.
 * Both functions give shares at a minimum. The difference never grows with the minimum,
 * so it crosses zero at most once. There is no such value without a crossing, where the
 * shares jump past each other, or where hardly any words are left for both.
 */
export function evenPoint(
  own: (min: number) => number, other: (min: number) => number, lowest: number, highest: number,
): number | null {
  const gap = (min: number): number => own(min) - other(min);
  if (gap(lowest) < 0 || gap(highest) > 0) return null;
  let best = lowest;
  let smallest = Infinity;
  for (let min = lowest; min <= highest; min++) {
    const size = Math.abs(gap(min));
    if (size < smallest) [best, smallest] = [min, size];
  }
  return smallest <= CLOSE && own(best) >= NOTABLE ? best : null;
}
