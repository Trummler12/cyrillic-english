import { withoutWritten } from '../engine/phonemes.ts';
import type { LanguageRules } from './rules.ts';

export type Dictionary = Pick<ReadonlyMap<string, string>, 'get' | 'has'>;

/** Marks the pronunciation of a word with a capital, where the same letters are another word without it: "weg" and "Weg". */
export const CAPITAL = '^';

export const withoutStress = (ipa: string): string => ipa.replace(/[ˈˌ]/g, '');

/** The pronunciations if only the stress tells them apart, as in "Unterschied" and "unterschied"; otherwise null. */
export function onlyStressDiffers(variants: readonly string[]): string[] | null {
  const plain = variants.map((ipa) => ipa.replace(CAPITAL, ''));
  return new Set(plain.map((ipa) => withoutWritten(withoutStress(ipa)))).size === 1 ? plain : null;
}

/** What the bubble shows where it stays open which one is meant: without the stress if that tells them apart, otherwise all. */
export const allReadings = (variants: readonly string[]): string =>
  (onlyStressDiffers(variants) ? withoutStress(variants[0]!) : variants.join('|')).replaceAll(CAPITAL, '');

/**
 * Looks words up in the text itself, whose lines are sorted. A map of all words takes up to a second to
 * build and twice the memory, which adds up where a page has words of many languages.
 */
export function openDictionary(tsv: string): Dictionary {
  const get = (word: string): string | undefined => {
    let [from, to] = [0, tsv.length];
    while (from < to) {
      const middle = (from + to) >> 1;
      const start = middle === 0 ? 0 : tsv.lastIndexOf('\n', middle - 1) + 1;
      const tab = tsv.indexOf('\t', start);
      const found = tab < 0 ? -1 : tsv.indexOf('\n', tab);
      const end = found < 0 ? tsv.length : found;
      const key = tsv.slice(start, tab < 0 ? end : tab);
      if (key === word) return tab < 0 ? undefined : tsv.slice(tab + 1, end);
      if (key < word) from = end + 1;
      else to = start;
    }
    return undefined;
  };
  return { get, has: (word) => get(word) !== undefined };
}

export function parseDictionary(tsv: string): Map<string, string> {
  const dict = new Map<string, string>();
  for (const line of tsv.split('\n')) {
    const tab = line.indexOf('\t');
    if (tab > 0) dict.set(line.slice(0, tab), line.slice(tab + 1));
  }
  return dict;
}

/**
 * Returns all pronunciations of a word as the dictionary spells it, or null. An entry without any
 * is a foreign word that only looks like a compound.
 */
export function lookUp(dict: Dictionary, word: string, rules: Pick<LanguageRules, 'shortS' | 'compound'>): string[] | null {
  const direct = dict.get(word);
  if (direct !== undefined) return direct === '' ? null : direct.split('|');

  const { shortS } = rules;
  if (shortS && word.endsWith("'s")) {
    return lookUp(dict, word.slice(0, -2), rules)?.map((ipa) => `${ipa} ${shortS(ipa)}`) ?? null;
  }
  return rules.compound?.(dict, word) ?? null;
}
