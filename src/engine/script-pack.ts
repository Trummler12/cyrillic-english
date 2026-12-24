/** What a grapheme follows: the word start, a consonant or a vowel (j and w count as vowels). */
export type Position = 'start' | 'consonant' | 'vowel';

/** One letter or letter group and how readers of the script pronounce it. */
export interface Grapheme {
  text: string;
  /** Its own sounds in the script's language, separated by spaces. */
  sounds: string;
  /** Limits the reading to certain positions. */
  after?: Position[];
  /** Limits the reading to unstressed syllables. */
  unstressed?: boolean;
  /** Extra distance where the letters stand for the sounds only loosely. */
  penalty?: number;
}

/**
 * Describes a script by itself. It knows nothing about English: which letters
 * suit an English sound follows from the phonetic distance.
 */
export interface ScriptPack {
  id: string;
  /** BCP 47 tag of the language whose reading rules apply. */
  lang: string;
  name: string;
  graphemes: Grapheme[];
}
