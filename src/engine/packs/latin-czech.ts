import type { Grapheme, Position, ScriptPack } from '../script-pack.ts';
import { LATIN_NG, LATIN_TH, letters, softLetters, softWith, zAs } from './latin.ts';

/** d, t and n are soft before an i, so that a y keeps them hard: "ty", but "ti". */
const DENTAL: Position = 'hard';
/** b, p and v, after which ě stands for je. */
const LABIAL: Position = '~labial';
const NOT_DENTAL: Position[] = ['start', 'vowel', 'consonant', 'soft', LABIAL];

/** Letters for a short and a long vowel. */
const vowel = (short: string, long: string, sounds: string, rules: Omit<Grapheme, 'text' | 'sounds'> = {}): Grapheme[] => [
  { text: short, sounds, length: 'short', ...rules }, { text: long, sounds, length: 'long', ...rules },
];

export const short = (one: Grapheme): Grapheme => ({ ...one, length: 'short' });
export const long = (one: Grapheme): Grapheme => ({ ...one, length: 'long' });

/** What Czech and Slovak share. */
export const czechoslovak: readonly Grapheme[] = [
  ...letters({ k: 'k', g: 'ɡ', f: 'f', s: 's', z: 'z', š: 'ʃ', ž: 'ʒ', c: 't͡ s', č: 't͡ ʃ', dž: 'd͡ ʒ', dz: 'd͡ z', ch: 'x', h: 'h', m: 'm', l: 'l', r: 'r' }),
  ...letters({ p: 'p', b: 'b', v: 'v' }, { leaves: LABIAL }),
  ...letters({ t: 't', d: 'd', n: 'n' }, { leaves: DENTAL }),
  { text: 'h', sounds: 'ɦ' },
  ...softLetters({ t: 'ť', d: 'ď', n: 'ň' }),
  ...LATIN_TH.map((one) => ({ ...one, leaves: DENTAL })),
  ...LATIN_NG,
  // As in "viski", but "au" and "ou" are diphthongs.
  { text: 'v', sounds: 'w', notAfter: ['vowel'], strict: true, penalty: 0.1, leaves: LABIAL },
  { text: 'u', sounds: 'w', after: ['vowel'], leaves: 'consonant' },

  ...vowel('a', 'á', 'a'), ...vowel('e', 'é', 'ɛ'), ...vowel('o', 'ó', 'ɔ'), ...vowel('u', 'ú', 'u', { full: true }),
  ...vowel('i', 'í', 'i', { after: NOT_DENTAL, full: true }), ...vowel('y', 'ý', 'i', { after: [DENTAL], full: true }),
  ...['ɨ', 'ɯ'].map((sounds): Grapheme => ({ text: 'y', sounds, penalty: 0.1 })),
  // As in "mítink" and "komputer".
  { text: 'e', sounds: 'ə', penalty: 0.15 },
  { text: 'e', sounds: 'ɜ', penalty: 0.15 },
  { text: 'e', sounds: 'ø', penalty: 0.2 },
  // As in "Miler" and "Dysldorf".
  { text: 'i', sounds: 'y', after: NOT_DENTAL, penalty: 0.2 },
  { text: 'y', sounds: 'y', after: [DENTAL], penalty: 0.2 },
  { text: 'j', sounds: 'j' },
];

export const latinCzech: ScriptPack = {
  lang: 'cs-Latn',
  follows: ['a$'],
  // The place in a word decides between the letters that sound alike.
  distinct: true,
  doubled: 'none',
  example: 'čěř',
  additions: { es: zAs('s'), cs: letters({ ř: 'r ʒ' }), },
  graphemes: [
    ...czechoslovak,
    ...softLetters({ l: 'lj' }),
    // As in "děti", "nic", "město" and "pět".
    ...(['t', 'd', 'n'] as const).flatMap((sound) => [
      ...softWith(sound, `${sound}ě`, 'ɛ'), ...softWith(sound, `${sound}i`, 'i').map(short), ...softWith(sound, `${sound}í`, 'i').map(long),
    ]),
    ...softWith('n', 'ě', 'ɛ').map(({ text, sounds }) => ({ text: `m${text}`, sounds: `m ${sounds}` })),
    { text: 'ě', sounds: 'j ɛ', after: [LABIAL] },
  ],
};
