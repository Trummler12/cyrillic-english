import type { LanguageRules } from './rules.ts';

export type Dictionary = Map<string, string>;

/** Marks the pronunciation of a word with a capital, where the same letters are another word without it: "weg" and "Weg". */
export const CAPITAL = '^';

export const withoutStress = (ipa: string): string => ipa.replace(/[ˈˌ]/g, '');

/** The pronunciations if only the stress tells them apart, as in "Unterschied" and "unterschied"; otherwise null. */
export function onlyStressDiffers(variants: readonly string[]): string[] | null {
  const plain = variants.map((ipa) => ipa.replace(CAPITAL, ''));
  return new Set(plain.map(withoutStress)).size === 1 ? plain : null;
}

/** What the bubble shows where it stays open which one is meant: without the stress if that tells them apart, otherwise all. */
export const allReadings = (variants: readonly string[]): string =>
  (onlyStressDiffers(variants) ? withoutStress(variants[0]!) : variants.join('|')).replaceAll(CAPITAL, '');

export function parseDictionary(tsv: string): Dictionary {
  const dict: Dictionary = new Map();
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
