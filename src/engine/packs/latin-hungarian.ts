import type { Grapheme, ScriptPack } from '../script-pack.ts';
import { LATIN_NG, LATIN_TH, letters, softBeforeI, softLetters, zAs } from './latin.ts';

const SOFT = { t: 'ty', d: 'gy', n: 'ny', l: 'ly' };

/** Letters for a short and a long vowel. */
const vowel = (short: string, long: string, sounds: string): Grapheme[] => [
  { text: short, sounds, length: 'short' }, { text: long, sounds, length: 'long' },
];

export const latinHungarian: ScriptPack = {
  lang: 'hu-Latn',
  follows: ['a$'],
  // Each letter has a sound of its own.
  distinct: true,
  example: 'áőű',
  additions: { es: zAs('sz') },
  graphemes: [
    ...letters({
      p: 'p', b: 'b', t: 't', d: 'd', k: 'k', g: 'ɡ', f: 'f', v: 'v', sz: 's', z: 'z', s: 'ʃ', zs: 'ʒ', c: 't͡ s', dz: 'd͡ z', cs: 't͡ ʃ', dzs: 'd͡ ʒ', h: 'h', m: 'm', n: 'n', l: 'l', r: 'r', j: 'j',
    }),
    ...softLetters(SOFT), ...softBeforeI(SOFT),
    // Of two or three letters that count as one, only the first is written twice.
    ...letters({ ssz: 's s', ss: 'ʃ ʃ', zzs: 'ʒ ʒ', ccs: 't͡ ʃ t͡ ʃ', ddzs: 'd͡ ʒ d͡ ʒ' }, { held: true }),
    ...letters({ tty: 'c c', ggy: 'ɟ ɟ', nny: 'ɲ ɲ', lly: 'ʎ ʎ' }, { held: true }),
    ...letters({ tty: 't t ʝ', ggy: 'd d ʝ', nny: 'n n ʝ', lly: 'l l ʝ' }, { held: true, leaves: 'soft' }),
    // The j between an i and another vowel is only heard: "miatt", "mai".
    { text: 'i', sounds: 'i j', length: 'short', notAtEnd: true, leaves: 'start' },
    { text: 'i', sounds: 'j i', after: ['vowel'] },
    // As in "Bach".
    { text: 'h', sounds: 'x', penalty: 0.05 },
    ...LATIN_TH,
    ...LATIN_NG,
    // As in "viszki", but "u" at the end of a diphthong, as in "autó".
    { text: 'v', sounds: 'w', notAfter: ['vowel'], strict: true, penalty: 0.1 },
    { text: 'u', sounds: 'w', after: ['vowel'], leaves: 'consonant' },

    // The a sounds darker, but stands for any short one, as in "taxi" and "Itália".
    ...vowel('a', 'á', 'a'),
    { text: 'e', sounds: 'ɛ' },
    { text: 'é', sounds: 'e', length: 'long' },
    ...vowel('i', 'í', 'i'), ...vowel('o', 'ó', 'o'), ...vowel('u', 'ú', 'u').map((one) => ({ ...one, full: true })), ...vowel('ö', 'ő', 'ø'), ...vowel('ü', 'ű', 'y'),
    // As in "letör" and "börd", the way Hungarian books spell out English words.
    { text: 'ö', sounds: 'ə', penalty: 0.1 },
    { text: 'ö', sounds: 'ɜ', penalty: 0.1 },
    ...['ɨ', 'ɯ'].map((sounds): Grapheme => ({ text: 'i', sounds, penalty: 0.15 })),
  ],
};
