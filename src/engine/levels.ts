import { HIGHEST_MATCH, LOWEST_MATCH } from '../shared/config.ts';

/**
 * How well a script suits the words of a sample, worked out beforehand, as comparing the sounds takes
 * up to seconds. For each word, one letter gives the highest minimum match on the slider that it still
 * meets, from "A" for the lowest one, or "." for none. A slider can tell no more than that.
 */
export type Levels = string;

const letterOf = (min: number): string => String.fromCharCode(65 + min - LOWEST_MATCH);

export const levelsOf = (matches: readonly number[]): Levels => matches.map((match) => {
  for (let min = HIGHEST_MATCH; min >= LOWEST_MATCH; min--) if (match >= min / 100) return letterOf(min);
  return '.';
}).join('');

/** The matches, from 0 to 1, rounded down to what the slider can tell. */
export const matchesIn = (levels: Levels): number[] =>
  Array.from(levels, (letter) => (letter === '.' ? 0 : (letter.charCodeAt(0) - 65 + LOWEST_MATCH) / 100));

/** One line for each dialect: its name, a tab and the levels, in the order of the words of its sample. */
export const parseLevels = (tsv: string): Map<string, Levels> =>
  new Map(tsv.trim().split('\n').map((line) => line.split('\t') as [string, Levels]));
