import type { Grapheme, Position, ScriptPack } from '../script-pack.ts';
import { LATIN_NG, LATIN_TH, letters, softBeforeI, softLetters, softWith, zAs } from './latin.ts';

/** After a c or g with its hard sound, which it has before anything but an e or i. */
const HARD: Position = 'hard';
/** After a ch or gh, which only stands before an e or i. */
const FRONT: Position = '~front';
const PLAIN: Position[] = ['start', 'vowel', 'consonant', 'soft'];
const BACK_VOWELS = { a: 'a', o: 'ɔ', u: 'u' };

/** Before an e or i, these letters have their soft sound by themselves, and before other vowels an i tells it: "cena", "ciao". */
const palatal = (text: string, sounds: string): Grapheme[] => [
  ...letters({ [`${text}e`]: `${sounds} ɛ`, [`${text}i`]: `${sounds} i` }),
  ...Object.entries(BACK_VOWELS).map(([vowel, sound]): Grapheme => ({ text: `${text}i${vowel}`, sounds: `${sounds} ${sound}` })),
];

export const latinItalian: ScriptPack = {
  lang: 'it-Latn',
  follows: ['a$'],
  // The place in a word decides between the letters that sound alike.
  distinct: true,
  example: 'chg',
  additions: { es: zAs('s') },
  graphemes: ([
    ...letters({ p: 'p', b: 'b', t: 't', d: 'd', f: 'f', v: 'v', s: 's', z: 't͡ s', m: 'm', n: 'n', l: 'l', r: 'r' }),
    // Between vowels, an s is mostly read like this.
    { text: 's', sounds: 'z', penalty: 0.05 },
    { text: 'z', sounds: 'd͡ z' },
    ...letters({ c: 'k', g: 'ɡ' }, { leaves: HARD }),
    ...letters({ ch: 'k', gh: 'ɡ' }, { leaves: FRONT }),
    { text: 'qu', sounds: 'k w', leaves: 'consonant' },
    // As in "scuola".
    { text: 'scuo', sounds: 's k w ɔ', unusual: -1 },
    ...palatal('c', 't͡ ʃ'), ...palatal('g', 'd͡ ʒ'), ...palatal('sc', 'ʃ'), ...palatal('g', 'ʒ').map((one) => ({ ...one, penalty: 0.1 })),
    // Held longer, only the first letter is written twice.
    ...palatal('cc', 't͡ ʃ t͡ ʃ').map((one) => ({ ...one, held: true })), ...palatal('gg', 'd͡ ʒ d͡ ʒ').map((one) => ({ ...one, held: true })),
    // As in "show", "sketch" and "bridge", which Italian leaves as they are.
    { text: 'sh', sounds: 'ʃ', penalty: 0.05 },
    { text: 'tch', sounds: 't͡ ʃ', penalty: 0.05 },
    { text: 'ge', sounds: 'd͡ ʒ', atEnd: true, penalty: 0.1 },
    { text: 'ge', sounds: 'ʒ', atEnd: true, penalty: 0.1 },
    ...softLetters({ n: 'gn' }).map((one): Grapheme => ({ ...one, notAtEnd: true })), ...softBeforeI({ n: 'gn', l: 'gl' }), ...softLetters({ l: 'gli' }),
    ...Object.entries({ ...BACK_VOWELS, e: 'ɛ' }).flatMap(([vowel, sound]) => softWith('l', `gli${vowel}`, sound)),
    ...LATIN_TH,
    ...LATIN_NG,
    // Silent in Italian, but known from other languages.
    ...letters({ h: 'h' }, { penalty: 0.05 }), ...letters({ h: 'x' }, { penalty: 0.15 }),
    // As in "uomo" and "guerra".
    { text: 'u', sounds: 'w', after: ['start', 'vowel', 'consonant', HARD], leaves: 'consonant' },

    ...letters(BACK_VOWELS, { after: [...PLAIN, HARD], full: true }),
    ...letters({ e: 'ɛ', i: 'i' }, { after: [...PLAIN, FRONT], full: true }),
    { text: 'e', sounds: 'ə', after: [...PLAIN, FRONT], penalty: 0.15 },
    { text: 'e', sounds: 'ɜ', after: [...PLAIN, FRONT], penalty: 0.15 },
    { text: 'e', sounds: 'ø', after: [...PLAIN, FRONT], penalty: 0.2 },
    ...['ɨ', 'ɯ', 'y'].map((sounds): Grapheme => ({ text: 'i', sounds, after: [...PLAIN, FRONT], penalty: 0.2 })),
    // As in "ieri", "piano" and "chiesa". After an l or n, the letters for soft consonants come first.
    { text: 'i', sounds: 'j', after: [...PLAIN, FRONT], leaves: 'consonant', joins: true, penalty: 0.005 },
  ] satisfies Grapheme[]).map((one: Grapheme) => (one.after ? one : { ...one, notAfter: [FRONT] })),
};
