// What each sound is like. The rules for comparing them are in `phonetics.ts`. Letter values only depend on the sounds that a
// pair has, so that adding some for a new language leaves the values of the others alone.

export interface Vowel {
  kind: 'vowel';
  /** 0 open to 1 close. */
  height: number;
  /** 0 front to 1 back. */
  back: number;
  rounded: boolean;
  /** Set for j and w, which are i and u without a syllable of their own. */
  glide: boolean;
}

type Articulator = 'lips' | 'tip' | 'body' | 'throat';
type Hiss = 'none' | 'sharp' | 'dull';
type Manner = 'tap' | 'stop' | 'weak' | 'affricate' | 'fricative' | 'nasal' | 'approximant' | 'trill' | 'lateral';

export interface Consonant {
  kind: 'consonant';
  articulator: Articulator;
  /** 0 lips to 1 throat. */
  place: number;
  manner: Manner;
  voiced: boolean;
  /** Sharp hiss as in s, dull hiss as in ʃ, or none. The ear keeps these well apart. */
  hiss: Hiss;
}

const vowel = (height: number, back: number, rounded = false, glide = false): Vowel => ({
  kind: 'vowel', height, back, rounded, glide,
});
const consonant = (articulator: Articulator, place: number, manner: Manner, voiced: boolean, hiss: Hiss = 'none'): Consonant => ({
  kind: 'consonant', articulator, place, manner, voiced, hiss,
});

export const TABLE: Readonly<Record<string, Vowel | Consonant>> = {
  i: vowel(1, 0), ɪ: vowel(0.83, 0.2), ɨ: vowel(1, 0.5), e: vowel(0.6, 0), ɛ: vowel(0.33, 0), æ: vowel(0.17, 0),
  a: vowel(0, 0.5), ɑ: vowel(0, 0.8), ɐ: vowel(0.17, 0.5), ʌ: vowel(0.25, 0.6), ə: vowel(0.5, 0.5), ɘ: vowel(0.5, 0.15),
  ɜ: vowel(0.45, 0.5, true), ɞ: vowel(0.45, 0.7, true), ɵ: vowel(0.6, 0.5, true), ɒ: vowel(0, 1, true), ɔ: vowel(0.33, 1, true),
  // Halfway between e and ɛ, and between o and ɔ.
  'e̞': vowel(0.47, 0), 'o̞': vowel(0.45, 1, true),
  o: vowel(0.55, 1, true), ʊ: vowel(0.83, 0.8, true), u: vowel(1, 1, true),
  y: vowel(1, 0, true), ʏ: vowel(0.83, 0.2, true), ø: vowel(0.6, 0, true), œ: vowel(0.33, 0, true),
  // Close and rounded between front and back, like the u of many languages after a soft consonant.
  'u̟': vowel(1, 0.4, true),
  // The one of "goose" in Australia and Scotland. Being rounded, it is heard as an u rather than an i.
  ʉ: vowel(1, 0.7, true),
  // The short u of Swedish, which is an u to other ears as well.
  'ʉ̞': vowel(0.83, 0.7, true),
  // Back without rounding, like the ъ of Bulgarian and the ы of Kazakh.
  ɤ: vowel(0.45, 0.7), ɯ: vowel(1, 0.8),
  j: vowel(1, 0, false, true), w: vowel(1, 1, true, true), ɥ: vowel(1, 0, true, true),
  // What is heard of a j between a soft consonant and a vowel.
  ʲ: vowel(1, 0, false, true),
  // The j at the end of ɲ and ʎ. It sounds like any other, but scripts that have letters for these sounds write no i there.
  ʝ: vowel(1, 0, false, true),

  p: consonant('lips', 0, 'stop', false), b: consonant('lips', 0, 'stop', true),
  ɸ: consonant('lips', 0, 'fricative', false),
  f: consonant('lips', 0.1, 'fricative', false), v: consonant('lips', 0.1, 'fricative', true),
  m: consonant('lips', 0, 'nasal', true),
  θ: consonant('tip', 0.3, 'fricative', false), ð: consonant('tip', 0.3, 'fricative', true),
  t: consonant('tip', 0.35, 'stop', false), d: consonant('tip', 0.35, 'stop', true),
  't͡': consonant('tip', 0.35, 'affricate', false), 'd͡': consonant('tip', 0.35, 'affricate', true),
  s: consonant('tip', 0.35, 'fricative', false, 'sharp'), z: consonant('tip', 0.35, 'fricative', true, 'sharp'),
  ʃ: consonant('tip', 0.45, 'fricative', false, 'dull'), ʒ: consonant('tip', 0.45, 'fricative', true, 'dull'),
  ʂ: consonant('tip', 0.5, 'fricative', false, 'dull'), ʐ: consonant('tip', 0.5, 'fricative', true, 'dull'),
  ɕ: consonant('tip', 0.55, 'fricative', false, 'dull'), ʑ: consonant('tip', 0.55, 'fricative', true, 'dull'),
  n: consonant('tip', 0.35, 'nasal', true), l: consonant('tip', 0.35, 'lateral', true),
  ɹ: consonant('tip', 0.45, 'approximant', true), r: consonant('tip', 0.35, 'trill', true),
  ɾ: consonant('tip', 0.4, 'tap', true),
  k: consonant('body', 0.8, 'stop', false), ɡ: consonant('body', 0.8, 'stop', true),
  // At the uvula, but heard as an r by speakers of most languages.
  ʁ: consonant('body', 0.9, 'trill', true),
  ç: consonant('body', 0.65, 'fricative', false), x: consonant('body', 0.8, 'fricative', false), ŋ: consonant('body', 0.8, 'nasal', true),
  h: consonant('throat', 1, 'fricative', false), ɦ: consonant('throat', 1, 'fricative', true),
  // Soft consonants, where no vowel follows.
  ɲ: consonant('tip', 0.6, 'nasal', true), ʎ: consonant('tip', 0.6, 'lateral', true),
  c: consonant('tip', 0.6, 'stop', false), ɟ: consonant('tip', 0.6, 'stop', true),
  // Between a stop and a fricative.
  ɣ: consonant('body', 0.8, 'weak', true),
  // What is heard after a vowel through the nose. It takes on the place of what follows.
  ɴ: consonant('body', 0.8, 'nasal', true),
};

/** Phonemes that scripts spell as several sounds. */
export const SPLIT: Readonly<Record<string, string>> = {
  eɪ: 'e j', aɪ: 'a j', ɔɪ: 'ɔ j', aʊ: 'a w', oʊ: 'o w', əʊ: 'ɞ w', ɪə: 'ɪ ə', ɛə: 'ɛ ə', ʊə: 'ʊ ə',
  tʃ: 't͡ ʃ', dʒ: 'd͡ ʒ', ts: 't͡ s', dz: 'd͡ z', tʂ: 't͡ ʂ', dʐ: 'd͡ ʐ', tɕ: 't͡ ɕ', dʑ: 'd͡ ʑ', pf: 'p f',
  aj: 'a j', ej: 'e j', ɛj: 'ɛ j', oj: 'o j', ɔj: 'ɔ j', uj: 'u j', aw: 'a w', ew: 'e w', ɛw: 'ɛ w', iw: 'i w', ow: 'o w', ɔw: 'ɔ w', ɐw: 'ɐ w', ɐj: 'ɐ j',
  // The Czech ř, as in "Дворжак" for "Dvořák".
  'r̝': 'r ʒ',
};
