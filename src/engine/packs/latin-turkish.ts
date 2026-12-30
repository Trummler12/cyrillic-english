import type { Grapheme, Position, ScriptPack } from '../script-pack.ts';
import { LATIN_NG, LATIN_TH, letters, softBeforeI, softLetters, zAs } from './latin.ts';

/** After i, a y comes before the next vowel: "İtalya", "piyano", "biyoloji". */
const AFTER_I: Position = '~after-i';
const SOFT = { n: 'ny', l: 'ly', t: 'ky', d: 'gy' };
const NOT_CONSONANT: Position[] = ['start', 'vowel', AFTER_I];

/** A vowel, which gets a y after an i. */
const vowel = (text: string, sounds: string, penalty = 0): Grapheme[] => [
  { text, sounds, notAfter: [AFTER_I], penalty },
  { text: `y${text}`, sounds, after: [AFTER_I], penalty: penalty + 0.02 },
];

export const latinTurkish: ScriptPack = {
  lang: 'tr-Latn',
  // As in "sofa". Any other schwa is an ı, as in "letır", the way Turkish books spell out English words.
  follows: ['a$'],
  // Each letter has a sound of its own.
  distinct: true,
  doubled: 'single',
  example: 'çğş',
  additions: { es: zAs('s') },
  graphemes: [
    ...letters({
      p: 'p', b: 'b', t: 't', d: 'd', k: 'k', g: 'ɡ', f: 'f', v: 'v', s: 's', z: 'z', ş: 'ʃ', j: 'ʒ', ç: 't͡ ʃ', c: 'd͡ ʒ', h: 'h', m: 'm', n: 'n', l: 'l', r: 'r',
    }),
    // As in "Agora". A ğ is hardly heard at all, and never begins a word.
    { text: 'g', sounds: 'ɣ', penalty: 0.05 },
    // As in "İngiliz".
    { text: 'ng', sounds: 'ɲ ɡ' },
    // As in "İspanya" and "Sevilya".
    ...softLetters(SOFT), ...softBeforeI(SOFT).map((one): Grapheme => ({ ...one, leaves: AFTER_I })),
    // As in "Bach".
    { text: 'h', sounds: 'x', penalty: 0.05 },
    ...LATIN_TH,
    ...LATIN_NG,
    // As in "viski", but "şou" at the end of a diphthong.
    { text: 'v', sounds: 'w', notAfter: ['vowel'], strict: true, penalty: 0.1 },
    { text: 'u', sounds: 'w', after: ['vowel'], leaves: 'consonant' },

    ...vowel('a', 'a'),
    ...vowel('e', 'ɛ'),
    ...vowel('ı', 'ɯ'),
    ...vowel('ı', 'ɨ', 0.05),
    ...vowel('ı', 'ə', 0.1),
    { text: 'i', sounds: 'i', leaves: AFTER_I, full: true },
    ...vowel('o', 'ɔ'),
    ...vowel('ö', 'ø'),
    // As in "sörf".
    ...vowel('ö', 'ɜ', 0.1),
    ...vowel('u', 'u'),
    ...vowel('ü', 'y'),
    { text: 'y', sounds: 'j', after: NOT_CONSONANT },
    // As in "İtalya" and "radyo".
    ...([['ya', 'a'], ['ye', 'ɛ'], ['yı', 'ɯ'], ['yo', 'ɔ'], ['yö', 'ø'], ['yu', 'u'], ['yü', 'y']] as const).map(([text, sounds]): Grapheme => ({ text, sounds: `j ${sounds}` })),
    { text: 'yi', sounds: 'j i', leaves: AFTER_I },
    { text: 'yı', sounds: 'j ə', penalty: 0.1 },
  ],
};
