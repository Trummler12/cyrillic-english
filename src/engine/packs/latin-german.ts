import type { Grapheme, Position, ScriptPack } from '../script-pack.ts';
import { letters, LATIN_NG, LATIN_TH, SHARP, SHORT, shortVowels, softBeforeI, softLetters, zAs } from './latin.ts';

/** After an e or i, a j stays one: "ei" would be read like "ai". */
const AFTER_E: Position = '~after-e';
const FRONT_VOWEL = /^i?e|^i/;
const SOFT = { n: 'nj', l: 'lj', t: 'tj', d: 'dj' };

export const latinGerman: ScriptPack = {
  lang: 'de-Latn',
  follows: ['a$'],
  // The place in a word decides between the letters that sound alike.
  distinct: true,
  doubled: 'none',
  example: 'äöü',
  additions: { es: zAs('s') },
  graphemes: [
    ...letters({
      p: 'p', b: 'b', t: 't', d: 'd', k: 'k', g: 'ɡ', f: 'f', w: 'v', sch: 'ʃ', tsch: 't͡ ʃ', dsch: 'd͡ ʒ', z: 't͡ s', ds: 'd͡ z', ch: 'x', h: 'h', m: 'm', n: 'n', l: 'l', r: 'r',
    }),
    { text: 's', sounds: 's', notAfter: ['vowel', AFTER_E] }, { text: `s${SHARP}`, sounds: 's', after: ['vowel', AFTER_E] },
    { text: 's', sounds: 'z' },
    // As in "Garasche", as many say it.
    { text: 'sch', sounds: 'ʒ', penalty: 0.1 },
    ...softLetters(SOFT), ...softBeforeI(SOFT),
    ...LATIN_TH,
    ...LATIN_NG,
    // As in "Balkong".
    { text: 'ng', sounds: 'ɴ', penalty: 0.05 },
    // As in "Quiz", "Winter" and "Haus".
    { text: 'qu', sounds: 'k w', leaves: 'consonant' },
    { text: 'w', sounds: 'w', notAfter: ['vowel'], strict: true, penalty: 0.1 },
    { text: 'u', sounds: 'w', after: ['vowel'], leaves: 'consonant' },
    // As in "Mai", but "nejschen" for "nation".
    { text: 'i', sounds: 'j', after: ['vowel'], leaves: 'consonant' },
    { text: 'j', sounds: 'j', notAfter: ['vowel'] },
    ...letters({ ja: 'j a', je: 'j ɛ', jo: 'j ɔ', ju: 'j u', jü: 'j y', jö: 'j ø' }, { after: ['vowel'] }),

    ...shortVowels({ a: 'a', e: 'ɛ', ä: 'æ', i: 'i', o: 'ɔ', u: 'u', ü: 'y', ö: 'ø' }).map((one): Grapheme => (FRONT_VOWEL.test(one.text) ? { ...one, leaves: AFTER_E } : one)),
    ...letters({ a: 'a', ä: 'ɛ', o: 'o', u: 'u', ü: 'y', ö: 'ø' }, { length: 'long', full: true }),
    { text: 'ie', sounds: 'i', length: 'long', full: true, leaves: AFTER_E },
    { text: 'e', sounds: 'e', length: 'long', leaves: AFTER_E },
    { text: 'e', sounds: 'ə', leaves: AFTER_E },
    // As in "Börger", as many say "burger".
    { text: 'ö', sounds: 'ɜ', penalty: 0.1 },
    ...['ɨ', 'ɯ'].map((sounds): Grapheme => ({ text: 'i', sounds, penalty: 0.15, leaves: AFTER_E })),
  ],
  rewrites: [
    // As in "Wasser", but "es" and "Osten".
    [`${SHORT}?s${SHARP}(?=[aeiouäöü])`, 'ss'], [SHARP, ''],
    // As in "sitti" and "letter", but "backen" and "Katze".
    [`${SHORT}k(?=[aeiouäöü])`, 'ck'], [`${SHORT}z(?=[aeiouäöü])`, 'tz'], [`${SHORT}([bdfglmnprt])(?=[aeiouäöü])`, '$1$1'],
    [SHORT, ''],
    // No letter comes three times in a row.
    ['(\\p{L})\\1{2,}', '$1$1'],
  ],
};
