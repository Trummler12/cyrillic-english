import { isVowel } from '../engine/phonemes.ts';

export interface Word {
  text: string;
  /** Lower-cased and with a straight apostrophe, as the dictionaries spell it. */
  key: string;
  start: number;
  end: number;
}

// Combining accents, soft hyphens and zero-width characters sit inside words.
const WORD =
  /(?<![\p{L}\p{N}\p{M}\u00AD\u200B-\u200D_@#/\\]|\p{L}\.)[A-Za-z]+(?:['’][A-Za-z]+)*(?![\p{L}\p{N}\p{M}\u00AD\u200B-\u200D_@/\\]|\.\p{L})/gu;

export function findWords(text: string): Word[] {
  return Array.from(text.matchAll(WORD), (m) => ({
    text: m[0],
    key: m[0].toLowerCase().replaceAll('’', "'"),
    start: m.index,
    end: m.index + m[0].length,
  }));
}

/** What can follow the period of an abbreviation, but hardly that of a sentence: "no. 5", "fig. 3", "approx. ten", "Sat., 3 May". */
const GOES_ON = /^\.(?:[,;:]|\s+[\da-z(])/;
/** Letters that are read as one vowel in most words. */
const VOWEL_LETTERS = /[aeiouy]+/g;

/**
 * Whether a word is cut short, going by what follows it, while its pronunciation is that of the
 * short form. "Etc." and "Jr." have more syllables than groups of vowels, so they are read in full.
 */
export function isCutShort({ key }: Word, ipa: string, after: string): boolean {
  return GOES_ON.test(after) && ipa.split(' ').filter(isVowel).length <= (key.match(VOWEL_LETTERS)?.length ?? 0);
}

/** "US" or "IT" is spelled out, not read as the word "us" or "it". */
export function isAcronym(word: string, sentence: string): boolean {
  if (word.length < 2 || word !== word.toUpperCase()) return false;
  // Two capital words on their own, as in a table cell, are not a sentence in capitals yet.
  return sentence !== sentence.toUpperCase() || findWords(sentence).length < 3;
}
