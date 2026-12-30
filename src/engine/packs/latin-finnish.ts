import type { Grapheme, ScriptPack } from '../script-pack.ts';
import { glideBefore, LATIN_NG, LATIN_TH, letters, softBeforeI, softLetters, zAs } from './latin.ts';

/** A long vowel is written twice. */
const VOWELS = Object.entries({ a: 'ɑ', e: 'e̞', i: 'i', o: 'o̞', u: 'u', y: 'y', ä: 'æ', ö: 'ø' }).flatMap(([text, sounds]): Grapheme[] => [
  { text, sounds, length: 'short', full: true }, { text: text + text, sounds, length: 'long', full: true },
]);
/** As in "letör" and "böörd", the way Finnish books spell out English words. */
const SCHWA: Grapheme[] = [
  { text: 'ö', sounds: 'ə', penalty: 0.1 },
  { text: 'ö', sounds: 'ɜ', length: 'short', penalty: 0.1 }, { text: 'öö', sounds: 'ɜ', length: 'long', penalty: 0.1 },
];
const SOFT = { n: 'nj', l: 'lj', t: 'tj', d: 'dj' };

export const latinFinnish: ScriptPack = {
  lang: 'fi-Latn',
  follows: ['a$'],
  // Each letter has a sound of its own.
  distinct: true,
  doubled: 'single',
  example: 'äöy',
  additions: { es: zAs('s') },
  graphemes: [
    ...letters({
      p: 'p', b: 'b', t: 't', d: 'd', k: 'k', g: 'ɡ', f: 'f', v: 'v', s: 's', z: 'z', š: 'ʃ', ž: 'ʒ', tš: 't͡ ʃ', dž: 'd͡ ʒ', ts: 't͡ s', h: 'h', m: 'm', n: 'n', l: 'l', r: 'r',
    }),
    // As in "Bach".
    { text: 'h', sounds: 'x', penalty: 0.05 },
    ...softLetters(SOFT), ...softBeforeI(SOFT),
    ...LATIN_TH,
    ...LATIN_NG,
    // As in "viski" and "kvartsi", but "u" at the end of a diphthong, as in "auto".
    { text: 'v', sounds: 'w', notAfter: ['vowel'], strict: true, penalty: 0.1 },
    { text: 'u', sounds: 'w', after: ['vowel'], leaves: 'consonant' },
    // As in "laiva" and "koira".
    { text: 'i', sounds: 'j', after: ['vowel'], leaves: 'consonant' },
    { text: 'j', sounds: 'j', notAfter: ['vowel'] },
    ...glideBefore('j', 'j', [...VOWELS, ...SCHWA]),

    ...VOWELS, ...SCHWA,
    ...['ɨ', 'ɯ'].map((sounds): Grapheme => ({ text: 'y', sounds, penalty: 0.15 })),
  ],
};
