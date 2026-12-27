import type { Context, LanguageRules } from '../rules.ts';
import type { Word } from '../words.ts';

/** Words that are abbreviations too, or whose abbreviation the dictionary spells out. */
const SHORTENED = new Set('abs apr art aug bd co dez di do dr fr jan jul jun mi min max mo mär nov nr okt sa sep so st str tel'.split(' '));
/** What can follow the period of an abbreviation: "Nr. 5", "Str., …". */
const GOES_ON = /^\.(?:[,;:]|\s+[\da-zäöü(])/;

/** Marks the pronunciation of a word with a capital, where the same letters are another word without it: "weg" and "Weg". */
const CAPITAL = '^';

/** A noun has a capital wherever it stands, but at the beginning of a sentence any word has one. */
function pickPronunciation(_word: string, variants: readonly string[], { words, at }: Context): string | null {
  const noun = variants.find((ipa) => ipa.startsWith(CAPITAL));
  if (!noun) return variants[0] ?? null;
  if (!/^\p{Lu}/u.test(words[at]!.text)) return variants[0]!;
  return at === 0 ? null : noun.slice(CAPITAL.length);
}

export const german: LanguageRules = {
  letters: 'A-Za-zÄÖÜäöüß',
  // "z. B." and "5 m" are read in full, while "Vitamin C" is not.
  isShortened: ({ key }: Word, before, after) => (key.length === 1 && (after.startsWith('.') || /\d\s*$/.test(before)))
    || (SHORTENED.has(key) && GOES_ON.test(after)),
  shortS: () => 's',
  pickPronunciation,
};
