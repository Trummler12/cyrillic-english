import type { ScriptPack } from '../script-pack.ts';
import { glideBefore, LATIN_TH, letters, softBeforeI, softLetters, zAs } from './latin.ts';

/** The e stands for a schwa as well. */
const VOWELS = letters({ a: 'a', e: 'ɛ', i: 'i', o: 'ɔ', u: 'u' });
const SCHWA = letters({ e: 'ə' });
const SOFT = { n: 'ny', l: 'ly', t: 'ty', d: 'dy' };

export const latinIndonesian: ScriptPack = {
  lang: 'id-Latn',
  follows: ['a$'],
  // Each letter has a sound of its own.
  distinct: true,
  doubled: 'none',
  example: 'ngy',
  additions: { es: zAs('s') },
  graphemes: [
    ...letters({
      p: 'p', b: 'b', t: 't', d: 'd', k: 'k', g: 'ɡ', f: 'f', v: 'v', s: 's', z: 'z', sy: 'ʃ', c: 't͡ ʃ', j: 'd͡ ʒ', kh: 'x', h: 'h', m: 'm', n: 'n', ng: 'ŋ', l: 'l', r: 'r', 
    }),
    // As in "bank", but "mungkin".
    { text: 'nk', sounds: 'ŋ k', atEnd: true },
    // The end of a nasal vowel, as in "garson".
    { text: 'n', sounds: 'ɴ' },
    ...letters({ w: 'w', y: 'j' }, { notAfter: ['vowel'] }),
    ...softLetters(SOFT), ...softBeforeI(SOFT),
    ...LATIN_TH,
    // There is no such sound, but "garasi" and "televisi" would be read with an s.
    { text: 'z', sounds: 'ʒ', penalty: 0.2 },
    // As in "pulau" and "satai".
    { text: 'u', sounds: 'w', after: ['vowel'], leaves: 'consonant' },
    { text: 'i', sounds: 'j', after: ['vowel'], leaves: 'consonant' },
    ...glideBefore('w', 'w', [...VOWELS, ...SCHWA]), ...glideBefore('y', 'j', [...VOWELS, ...SCHWA]),

    ...VOWELS.map((one) => ({ ...one, full: true })), ...SCHWA,
    { text: 'e', sounds: 'ɜ', penalty: 0.1 },
    { text: 'e', sounds: 'ø', penalty: 0.2 },
    { text: 'i', sounds: 'y', penalty: 0.2 },
    { text: 'e', sounds: 'ɯ', penalty: 0.2 },
    { text: 'i', sounds: 'ɨ', penalty: 0.1 },
  ],
};
