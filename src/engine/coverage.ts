import { ENOUGH_WORDS } from '../shared/config.ts';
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

/** The highest minimum match, in percent, at which enough words are left; see `ENOUGH_WORDS`. */
export function startMatch(weights: readonly number[], matches: readonly number[]): number {
  for (let i = ENOUGH_WORDS.length - 1; i > 0; i--) {
    const [[from, few], [to, many]] = [ENOUGH_WORDS[i - 1]!, ENOUGH_WORDS[i]!];
    for (let min = to; min > from; min--) {
      const enough = few + ((many - few) * (min - from)) / (to - from);
      if (100 * shares(weights, [{ matches, min }])[0]! >= enough) return min;
    }
  }
  return ENOUGH_WORDS[0]![0];
}

/**
 * Shares further apart than this are not worth calling even. One step of the slider can move
 * several percent of the words, so with less the point would come and go as the other side changes.
 */
const CLOSE = 0.09;
/** Neither is it worth it where one side gets less than this. */
const NOTABLE = 0.01;

/**
 * The minimum match at which a script would get about as many words as something else, if there is one.
 * Both functions give shares at a minimum. Both sides are treated alike: where one is at its even
 * point, the other has one too, even if it always stays slightly behind.
 */
export function evenPoint(
  own: (min: number) => number, other: (min: number) => number, lowest: number, highest: number,
): number | null {
  let best: number | null = null;
  let smallest = CLOSE;
  for (let min = lowest; min <= highest; min++) {
    const [a, b] = [own(min), other(min)];
    if (Math.min(a, b) >= NOTABLE && Math.abs(a - b) < smallest) [best, smallest] = [min, Math.abs(a - b)];
  }
  return best;
}
