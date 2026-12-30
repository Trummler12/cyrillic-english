import type { Grapheme } from '../script-pack.ts';

/** Letters by their sounds. */
export const letters = (pairs: Readonly<Record<string, string>>, rules: Omit<Grapheme, 'text' | 'sounds'> = {}): Grapheme[] =>
  Object.entries(pairs).map(([text, sounds]) => ({ text, sounds, ...rules }));

/** The th sounds as in "Smit", for spellings without a letter that comes closer. */
export const LATIN_TH: readonly Grapheme[] = letters({ t: 'θ', d: 'ð' }, { penalty: 0.25 });
/** As in "banka" and "parking". */
export const LATIN_NG: readonly Grapheme[] = [
  ...letters({ nk: 'ŋ k', ng: 'ŋ ɡ' }, { penalty: 0.05 }),
  { text: 'ng', sounds: 'ŋ', penalty: 0.15 },
];
/** How soft consonants sound: by themselves or before an i, and before any other vowel. */
const SOFT = { t: ['c', 't ʝ', 't ʲ'], d: ['ɟ', 'd ʝ', 'd ʲ'], n: ['ɲ', 'n ʝ', 'n ʲ'], l: ['ʎ', 'l ʝ', 'l ʲ'] } as const;
export type Soft = keyof typeof SOFT;
/** Letters for a soft consonant, wherever it stands. */
export const softLetters = (pairs: Readonly<Partial<Record<Soft, string>>>): Grapheme[] =>
  Object.entries(pairs).flatMap(([sound, text]) => SOFT[sound as Soft].map((sounds): Grapheme => ({ text, sounds, leaves: 'soft' })));
/** The same before an i, where it would otherwise be taken for a hard one. */
export const softBeforeI = (pairs: Readonly<Partial<Record<Soft, string>>>): Grapheme[] =>
  Object.entries(pairs).map(([sound, text]) => ({ text: `${text}i`, sounds: `${SOFT[sound as Soft][0]} i` }));
/** Letters for a soft consonant together with a vowel that marks it as one: "tě" for "ťe". */
export const softWith = (sound: Soft, text: string, vowel: string): Grapheme[] => SOFT[sound].map((sounds) => ({ text, sounds: `${sounds} ${vowel}` }));

/** A j or w at the beginning of a syllable, where the end of a diphthong has another letter: "laiva", but "laulaja". */
export const glideBefore = (text: string, sound: string, vowels: readonly Grapheme[]): Grapheme[] =>
  vowels.map((one) => ({ ...one, text: text + one.text, sounds: `${sound} ${one.sounds}`, after: ['vowel'] }));

/** Names from Spain have the z of Latin America: "Saragosa". */
export const zAs = (text: string): Grapheme[] => [{ text, sounds: 'θ', penalty: 0.15 }];
