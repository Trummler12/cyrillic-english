import type { Grapheme, Position, ScriptPack } from '../script-pack.ts';
import { FRONT, HARD, hardAndFront, LATIN_TH, letters, softLetters, zAs } from './latin.ts';

const PLAIN: Position[] = ['start', 'vowel', 'consonant', 'soft'];
const BACK_VOWELS = { a: 'a', o: 'ɔ', u: 'u', ă: 'ə' };

/** Before an e or i, these letters have their soft sound by themselves, and before other vowels an i tells it: "cer", "ciocan". */
const palatal = (text: string, sounds: string): Grapheme[] => [
  ...letters({ [`${text}e`]: `${sounds} ɛ`, [`${text}i`]: `${sounds} i` }),
  ...Object.entries(BACK_VOWELS).map(([vowel, sound]): Grapheme => ({ text: `${text}i${vowel}`, sounds: `${sounds} ${sound}` })),
  // As in "meci".
  { text: `${text}i`, sounds, atEnd: true },
  { text: `${text}i`, sounds, notAtEnd: true, penalty: 0.05 },
];

export const latinRomanian: ScriptPack = {
  lang: 'ro-Latn',
  follows: ['a$'],
  // The place in a word decides between the letters that sound alike.
  distinct: true,
  doubled: 'none',
  example: 'ășț',
  additions: { es: zAs('s') },
  graphemes: ([
    ...letters({ p: 'p', b: 'b', t: 't', d: 'd', f: 'f', v: 'v', s: 's', z: 'z', ș: 'ʃ', j: 'ʒ', ț: 't͡ s', h: 'h', m: 'm', n: 'n', l: 'l', r: 'r' }),
    { text: 'h', sounds: 'x', penalty: 0.05 },
    ...hardAndFront({ k: ['c', 'ch'], g: ['g', 'gh'] }),
    ...palatal('c', 't͡ ʃ'), ...palatal('g', 'd͡ ʒ'),
    ...softLetters({ n: 'ni', l: 'li', t: 'ti', d: 'di' }),
    ...LATIN_TH,
    // The j between an i and another vowel is only heard: "martie".
    { text: 'i', sounds: 'i j', after: [...PLAIN, FRONT], notAtEnd: true },
    // As in "uischi" and "stau".
    { text: 'u', sounds: 'w', after: [...PLAIN, HARD], leaves: 'consonant' },

    ...letters(BACK_VOWELS, { after: [...PLAIN, HARD], full: true }),
    // An î stands at the ends of a word, and an â within.
    ...['ɨ', 'ɯ'].flatMap((sounds): Grapheme[] => [
      { text: 'î', sounds, after: ['start'] }, { text: 'î', sounds, after: [...PLAIN.slice(1), HARD], atEnd: true }, { text: 'â', sounds, after: [...PLAIN.slice(1), HARD], notAtEnd: true },
    ]),
    ...letters({ e: 'ɛ', i: 'i' }, { after: [...PLAIN, FRONT], full: true }),
    { text: 'ă', sounds: 'ɜ', after: [...PLAIN, HARD], penalty: 0.1 },
    { text: 'e', sounds: 'ø', after: [...PLAIN, FRONT], penalty: 0.2 },
    // As in "iubi" and "piatră".
    { text: 'i', sounds: 'j', after: [...PLAIN, FRONT], leaves: 'consonant', joins: true },
    { text: 'iu', sounds: 'y', after: PLAIN, penalty: 0.2 },
    { text: 'i', sounds: 'ʲ', atEnd: true, after: [...PLAIN, FRONT] },
  ] satisfies Grapheme[]).map((one: Grapheme) => (one.after ? one : { ...one, notAfter: [FRONT] })),
};
