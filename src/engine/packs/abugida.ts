import type { Grapheme, Position } from '../script-pack.ts';

// In the scripts of India and its neighbours, a consonant is read with a vowel, unless another vowel sign or
// a mark for none follows. A vowel after a consonant is such a sign, and a letter of its own elsewhere.

/** A consonant whose vowel is still open. */
export const BARE: Position = '~bare';
/** After a vowel, where consonants begin anew. */
export const VOWEL: Position = '~vowel';
/** After an i, which some scripts join with a y to the next vowel. */
export const AFTER_I: Position = '~after-i';
/** Where no consonant waits for a vowel. */
export const APART: Position[] = ['start', VOWEL, AFTER_I];

type Limits = Omit<Grapheme, 'text' | 'sounds' | 'after'>;

/** A consonant, or several that are written together, after a vowel and after another consonant. */
export const consonant = (virama: string) => (text: string, sounds: string, limits: Limits = {}): Grapheme[] => [
  { text, sounds, after: APART, leaves: BARE, ...limits },
  { text: virama + text, sounds, after: [BARE], leaves: BARE, ...limits },
];

/** A vowel as a letter and as a sign. The sign is empty for the vowel that a consonant has by itself. */
export const vowel = (letter: string, sign: string, sounds: string, limits: Limits = {}): Grapheme[] => [
  { text: letter, sounds, after: APART, leaves: VOWEL, ...limits },
  { text: sign, sounds, after: [BARE], leaves: VOWEL, ...limits },
];
