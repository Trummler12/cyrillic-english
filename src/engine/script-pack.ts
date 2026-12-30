import type { Dialect, Language } from '../shared/catalog.ts';

/**
 * What a grapheme follows: the word start, a consonant or a vowel (j and w count as vowels).
 * "hard" and "soft" are consonants that stay so whatever letter comes next. The others are for letters
 * that are read differently together: n, m and s, and "open" for vowels like α, ε and ο before ι.
 * A script whose letters depend on more than that names its own, with a "~" in front.
 */
export type Position = 'start' | 'consonant' | 'hard' | 'soft' | 'n' | 'm' | 's' | 'vowel' | 'open' | `~${string}`;

/** One letter or letter group and how readers of the script pronounce it. */
export interface Grapheme {
  text: string;
  /** Its own sounds in the script's language, separated by spaces. */
  sounds: string;
  /** Limits the reading to certain positions. */
  after?: Position[];
  /** Rules out certain positions. */
  notAfter?: Position[];
  /** Its vowel is a full one and cannot stand for a j or w. */
  full?: boolean;
  /** Limits it to the end of a word. */
  atEnd?: boolean;
  /** Keeps it from the end of a word, as more letters have to follow. */
  notAtEnd?: boolean;
  /** Limits the reading to long or short vowels of the source language, where the script has a letter for each. */
  length?: 'long' | 'short';
  /** A vowel letter without a syllable of its own. */
  joins?: boolean;
  /** Limits the reading to unstressed syllables. */
  unstressed?: boolean;
  /** Keeps an affricate or a glide in its sounds from standing for two sounds or a full vowel: "outside" has no ts. */
  strict?: boolean;
  /** Only for a consonant that is held longer, and begins twice: "ッタ" in "ファット". */
  held?: boolean;
  /**
   * Limits it to words of these languages or dialects, or rules them out, where the script has a habit of
   * its own for one. The usual reading should be the one without a limit or with `except`, so that a new
   * language has it from the start.
   */
  only?: readonly (Language | Dialect)[];
  except?: readonly (Language | Dialect)[];
  /** What it leaves behind for the next one, where its last sound does not tell. */
  leaves?: Position;
  /** A vowel that softens the consonant before it. */
  softens?: boolean;
  /** Extra distance where the letters stand for the sounds only loosely. */
  penalty?: number;
  /** Decides between spellings that suit a word equally well: the one with the lower sum is the usual one. */
  unusual?: number;
}

type Letter = 'a' | 'e' | 'i' | 'o' | 'u';
export type Written = Letter | `${Letter}r` | `${Letter}$`;

/** Whatever stands behind a schwa. */
export const ALL_LETTERS: readonly Written[] = ['a', 'e', 'i', 'o', 'u'].flatMap((letter) => [letter, `${letter}r`, `${letter}$`] as Written[]);

/** Marks the first consonant of a syllable in a script with `leading` vowels. It is never shown. */
export const ONSET = '|';

/**
 * Describes a script by itself. It knows nothing about English: which letters
 * suit an English sound follows from the phonetic distance.
 */
export interface ScriptPack {
  /** BCP 47 tag of the language whose reading rules apply. */
  lang: string;
  graphemes: Grapheme[];
  /**
   * Set if every letter has a sound of its own, as each kana is another syllable, or if those that share
   * one are not up for choice. Favouring rare letters would then only make words wrong, so it is not offered.
   */
  distinct?: boolean;
  /** Languages for which the pack is `distinct`, as they tell apart what others can swap. */
  distinctFor?: readonly Language[];
  /**
   * The only letters that may be favoured for being rare. Set where the place in a word decides between most of the others,
   * so that any swap with them would be a spelling mistake. Without it, all may be. One that is rare itself has to be named
   * along with its rival: with щ alone, it would replace every ш.
   */
  favoured?: string;
  /** Whether a word may get longer by that, as in Greek, where a γι tells a j that ι alone hides: "φιγι" for "fille". */
  lengthens?: boolean;
  /** Shown for the script's colour, where its first letters would not do. */
  example?: string;
  /** Letters that look different at the end of a word. */
  finals?: Readonly<Record<string, string>>;
  /**
   * What changes in a finished word, by regular expressions and their replacements, in this order. For rules that depend on what
   * comes next: a short vowel leaves a mark in its text, and a consonant between it and another vowel is written twice, as in "sitti".
   */
  rewrites?: readonly (readonly [pattern: string, replacement: string])[];
  /**
   * Vowels that are written before the consonants they follow in speech. Such consonants begin with
   * `ONSET`, which tells where the vowel goes: "|ก" and "เ" become "เก".
   */
  leading?: string;
  /**
   * Where a schwa is spelled like the letter it is written with: "сизон" for "season". An r after it can make a difference, and
   * so can the end of a word, for which "er" and "a$" stand. Other schwas get the letter that comes closest. Weak vowels
   * with another sound, as in the Russian "Москва", always follow their letter.
   */
  follows?: readonly Written[];
  /** Set where the dialect has only one e and one o. Dictionaries write them as e or as ɛ, which means nothing there. */
  oneMid?: boolean;
  /** Which long consonants are written twice, as in "мамма". Without it, all are, and with "single" only those that are one sound, not ts or tʃ. */
  doubled?: 'none' | 'nasals' | 'single';
  /** Whether words with several vowels carry a mark on the stressed one. */
  accented?: boolean;
  /** What only the names and loanwords from one language have. It is no part of the script by itself, unlike graphemes with `only`. */
  additions?: Partial<Record<Language | Dialect, readonly Grapheme[]>>;
}

/** Languages whose r before a consonant is a vowel or not heard at all, as in "park" and "Park". Others roll it. */
export const DROPS_R: Grapheme['only'] = ['en', 'de'];

/** As in "Вахид", but "Пулау". */
export const MALAY_W: Grapheme[] = [{ text: 'в', sounds: 'w', notAtEnd: true }, { text: 'у', sounds: 'w', atEnd: true }];
/** A Ukrainian "в" is nearly a vowel before a consonant, and its "г" an h. Both keep their letter in other Cyrillic: "Шевченко", "Харків", "Гоголь". */
export const UKRAINIAN: Grapheme[] = [{ text: 'в', sounds: 'w' }, { text: 'г', sounds: 'h' }];

/** For Cyrillic, as in "Смит". An f and a v would sound closer, but names never have them there. */
export const ENGLISH_TH: Grapheme[] = [{ text: 'т', sounds: 'θ', penalty: 0.25 }, { text: 'д', sounds: 'ð', penalty: 0.25 }];

/** For Cyrillic, as in "Лукаш": a Polish ł sounds like the w, which would be the same letter as the u after it. */
export const POLISH_L: Grapheme[] = [{ text: 'лу', sounds: 'w u' }];

/** For Cyrillic, as in "Сарагоса": Spanish z is always given by its other pronunciation. */
export const SPANISH_Z = { es: [{ text: 'с', sounds: 'θ', penalty: 0.15 }] } satisfies ScriptPack['additions'];
