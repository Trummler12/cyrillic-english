import type { Grapheme, ScriptPack } from '../script-pack.ts';
import { LATIN_NG, LATIN_TH, letters, SHORT, shortVowels, softBeforeI, softLetters, weak, zAs } from './latin.ts';

const SOFT = { n: 'nj', l: 'lj', t: 'tj', d: 'dj' };

export const latinSwedish: ScriptPack = {
  lang: 'sv-Latn',
  follows: ['a$'],
  // Each letter has a sound of its own.
  distinct: true,
  doubled: 'none',
  example: 'åäö',
  additions: { es: zAs('s') },
  graphemes: [
    ...letters({
      p: 'p', b: 'b', t: 't', d: 'd', k: 'k', g: 'ɡ', f: 'f', v: 'v', s: 's', tj: 'ɕ', h: 'h', m: 'm', n: 'n', l: 'l', r: 'r', ts: 't͡ s',
    }),
    ...letters({ sj: 'ʃ' }),
    // As in "Pusjkin" and "Sjostakovitj". The tj is closer to this one, but would make ш and ч the same.
    { text: 'sj', sounds: 'ʂ' },
    // As in "tjeckisk" and "djungel".
    ...letters({ tj: 't͡ ʃ', dj: 'd͡ ʒ' }, { penalty: 0.05 }),
    // Swedish has no voiced s, but knows the letter from names.
    { text: 'z', sounds: 'z', penalty: 0.1 },
    { text: 'sj', sounds: 'ʒ', penalty: 0.15 },
    { text: 'h', sounds: 'x', penalty: 0.1 },
    ...softLetters(SOFT), ...softBeforeI(SOFT),
    ...LATIN_TH,
    ...LATIN_NG,
    // As in "restaurang".
    { text: 'ng', sounds: 'ɴ', penalty: 0.05 },
    { text: 'v', sounds: 'w', notAfter: ['vowel'], strict: true, penalty: 0.1 },
    // As in "Europa" and "auktion".
    { text: 'u', sounds: 'w', after: ['vowel'], leaves: 'consonant' },
    { text: 'j', sounds: 'j' },

    ...shortVowels({ a: 'a', e: 'ɛ', ä: 'æ', i: 'i', å: 'ɔ', o: 'ʊ', u: 'ɵ', y: 'y', ö: 'œ' }),
    ...letters({ a: 'ɑ', e: 'e', ä: 'ɛ', i: 'i', å: 'o', o: 'u', u: 'ʉ', y: 'y', ö: 'ø' }, { length: 'long', full: true }),
    ...weak('e'),
    { text: 'ö', sounds: 'ɜ', penalty: 0.1 },
    ...['ɨ', 'ɯ'].map((sounds): Grapheme => ({ text: 'y', sounds, penalty: 0.15 })),
  ],
  rewrites: [
    // As in "sitta" and "vecka". At the end, only stressed vowels would have it: "hatt", but "musik".
    [`${SHORT}k(?=[aeiouyåäö])`, 'ck'], [`${SHORT}([bdfglmnprst])(?=[aeiouyåäö])`, '$1$1'],
    [SHORT, ''],
  ],
};
