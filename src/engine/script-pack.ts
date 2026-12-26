/**
 * What a grapheme follows: the word start, a consonant or a vowel (j and w count as vowels).
 * "hard" and "soft" are consonants that stay so whatever letter comes next. The others are for letters
 * that are read differently together: n, m and s, and "open" for vowels like α, ε and ο before ι.
 */
export type Position = 'start' | 'consonant' | 'hard' | 'soft' | 'n' | 'm' | 's' | 'vowel' | 'open';

/** One letter or letter group and how readers of the script pronounce it. */
export interface Grapheme {
  text: string;
  /** Its own sounds in the script's language, separated by spaces. */
  sounds: string;
  /** Limits the reading to certain positions. */
  after?: Position[];
  /** Rules out certain positions. */
  notAfter?: Position[];
  /** Limits the reading to long or short vowels of the source language, where the script has a letter for each. */
  length?: 'long' | 'short';
  /** A vowel letter without a syllable of its own. */
  joins?: boolean;
  /** Limits the reading to unstressed syllables. */
  unstressed?: boolean;
  /** What it leaves behind for the next one, where its last sound does not tell. */
  leaves?: Position;
  /** A vowel that softens the consonant before it. */
  softens?: boolean;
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
  /** Letters that look different at the end of a word. */
  finals?: Readonly<Record<string, string>>;
  /** Whether words with several vowels carry a mark on the stressed one. */
  accented?: boolean;
}
