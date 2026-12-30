import type { Grapheme, Position } from '../script-pack.ts';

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
/** After a c or g with its hard sound, which it has before anything but an e or i: "casa". */
export const HARD: Position = 'hard';
/** After letters for a k or g that only stand before an e or i: "chiesa", "guerra". */
export const FRONT: Position = '~front';
/** The consonants k and g, and an n before them, with the letters before an e or i and those before anything else. */
export const hardAndFront = ({ k, g }: Readonly<Record<'k' | 'g', readonly [plain: string, front: string]>>): Grapheme[] => ([HARD, FRONT] as const).flatMap((leaves, i) => [
  ...letters({ [k[i]!]: 'k', [g[i]!]: 'ɡ' }, { leaves }),
  ...letters({ [`n${k[i]!}`]: 'ŋ k', [`n${g[i]!}`]: 'ŋ ɡ' }, { leaves, penalty: 0.05 }),
  { text: `n${g[i]!}`, sounds: 'ŋ', leaves, penalty: 0.15 },
]);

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

/** Left by a short vowel for `rewrites`, which take it away again. It is never shown. */
export const SHORT = '\u0306';
/** Left by an s after a vowel, which has to be written twice before another one, as it would be voiced there. */
export const SHARP = '\u0307';
/** Letters for short vowels, where the consonant after them tells how long they are. One without a stress leaves it as it is: "bikejm". */
export const shortVowels = (pairs: Readonly<Record<string, string>>): Grapheme[] =>
  Object.entries(pairs).flatMap(([text, sounds]): Grapheme[] => [
    { text: text + SHORT, sounds, length: 'short', full: true }, { text, sounds, length: 'short', full: true, unstressed: true },
  ]);

/** A letter for a weak vowel. With a stress, as in "other", it would only be the last choice. */
export const weak = (text: string, rules: Omit<Grapheme, 'text' | 'sounds'> = {}): Grapheme[] => [
  { text, sounds: 'ə', ...rules, unstressed: true }, { text, sounds: 'ə', ...rules, penalty: 0.2 },
];
