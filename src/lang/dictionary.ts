import type { LanguageRules } from './rules.ts';

export type Dictionary = Map<string, string>;

export function parseDictionary(tsv: string): Dictionary {
  const dict: Dictionary = new Map();
  for (const line of tsv.split('\n')) {
    const tab = line.indexOf('\t');
    if (tab > 0) dict.set(line.slice(0, tab), line.slice(tab + 1));
  }
  return dict;
}

/** Returns all pronunciations of a word as the dictionary spells it, or null. */
export function lookUp(dict: Dictionary, word: string, { shortS }: Pick<LanguageRules, 'shortS'>): string[] | null {
  const direct = dict.get(word);
  if (direct) return direct.split('|');

  if (word.endsWith("'s")) {
    const stem = dict.get(word.slice(0, -2));
    return stem ? stem.split('|').map((ipa) => `${ipa} ${shortS(ipa)}`) : null;
  }
  return null;
}
