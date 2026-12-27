import type { Grapheme, Position } from '../script-pack.ts';

// In the scripts of India and its neighbours, a consonant is read with a vowel, unless another vowel sign or
// a mark for none follows. A vowel after a consonant is such a sign, and a letter of its own elsewhere.

/** A consonant whose vowel is still open. */
export const BARE: Position = '~bare';
/** The same after a stop or a hiss that is not at the start of a word, where some scripts join fewer letters. */
export const BARE_STOP: Position = '~bare-stop';
/** The same after t and d. */
export const BARE_T: Position = '~bare-t';
/** Any consonant whose vowel is still open. */
export const ANY_BARE: Position[] = [BARE, BARE_STOP, BARE_T];
/** After a vowel, where consonants begin anew. */
export const VOWEL: Position = '~vowel';
/** After an i, which some scripts join with a y to the next vowel. */
export const AFTER_I: Position = '~after-i';
/** After the u of a diphthong, where no vowel follows: a w before one is a consonant. */
export const AFTER_W: Position = '~after-w';
/** Where no consonant waits for a vowel. */
export const APART: Position[] = ['start', VOWEL, AFTER_I];

type Limits = Omit<Grapheme, 'text' | 'sounds' | 'after'>;

/**
 * A consonant, or several that are written together, after a vowel and after another consonant.
 * `leaves` is for what follows it inside a word, and `unjoined` tells after what it stands without the mark.
 */
export const consonant = (virama: string) => (text: string, sounds: string, limits: Limits = {}, unjoined: Position[] = []): Grapheme[] => [
  { text, sounds, leaves: BARE, ...limits, after: [VOWEL, AFTER_I, AFTER_W] },
  { text, sounds, ...limits, after: ['start'], leaves: BARE },
  { text: virama + text, sounds, leaves: BARE, ...limits, after: ANY_BARE.filter((one) => !unjoined.includes(one)) },
  ...(unjoined.length ? [{ text, sounds, leaves: BARE, ...limits, after: unjoined }] : []),
];

/** A vowel as a letter and as a sign. The sign is empty for the vowel that a consonant has by itself. */
export const vowel = (letter: string, sign: string, sounds: string, limits: Limits = {}): Grapheme[] => [
  { text: letter, sounds, after: APART, leaves: VOWEL, ...limits },
  { text: sign, sounds, after: ANY_BARE, leaves: VOWEL, ...limits },
];
