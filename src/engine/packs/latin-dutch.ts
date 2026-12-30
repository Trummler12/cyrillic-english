import type { Grapheme, Position, ScriptPack } from '../script-pack.ts';
import { LATIN_NG, LATIN_TH, letters, SHORT, shortVowels, softBeforeI, softLetters, zAs } from './latin.ts';

const SOFT = { n: 'nj', l: 'lj', t: 'tj', d: 'dj' };
/** After ie, a j stays one: "fiej". */
const AFTER_IE: Position = '~after-ie';
const VOWEL = '[aeiou]';

export const latinDutch: ScriptPack = {
  lang: 'nl-Latn',
  follows: ['a$'],
  // The place in a word decides between the letters that sound alike.
  distinct: true,
  doubled: 'none',
  example: 'ijg',
  additions: { es: zAs('s') },
  graphemes: [
    ...letters({
      p: 'p', b: 'b', t: 't', d: 'd', k: 'k', g: 'ɣ', f: 'f', v: 'v', s: 's', z: 'z', sj: 'ʃ', zj: 'ʒ', tsj: 't͡ ʃ', dzj: 'd͡ ʒ', ch: 'x', h: 'h', m: 'm', n: 'n', l: 'l', r: 'r',
    }),
    // As in "goal", which Dutch has only in loanwords.
    { text: 'g', sounds: 'ɡ', penalty: 0.1 },
    ...softLetters(SOFT), ...softBeforeI(SOFT),
    ...LATIN_TH,
    ...LATIN_NG,
    { text: 'w', sounds: 'w', notAfter: ['vowel'], strict: true, penalty: 0.05 },
    { text: 'u', sounds: 'w', after: ['vowel'], leaves: 'consonant' },
    { text: 'j', sounds: 'j', notAfter: ['vowel'] },
    { text: 'i', sounds: 'j', after: ['vowel'], leaves: 'consonant' },
    ...letters({ ja: 'j a', je: 'j ɛ', jo: 'j ɔ', joe: 'j u' }, { after: ['vowel'] }),

    ...shortVowels({ a: 'ɑ', e: 'ɛ', i: 'ɪ', o: 'ɔ', u: 'ʏ' }),
    ...letters({ aa: 'a', ee: 'e', oo: 'o', uu: 'y', oe: 'u', eu: 'ø' }, { length: 'long', full: true }),
    ...letters({ oe: 'u', uu: 'y' }, { length: 'short', full: true, penalty: 0.05 }),
    { text: 'ie', sounds: 'i', length: 'long', full: true, leaves: AFTER_IE }, { text: 'ie', sounds: 'i', length: 'short', full: true, penalty: 0.05, leaves: AFTER_IE },
    // The diphthongs of English and Dutch: "nation" as "neesjen", "show" as "sjoo".
    ...letters({ ee: 'e j', oo: 'o w', ij: 'ɛ j', ui: 'œ j' }, { strict: true }),
    { text: 'e', sounds: 'ə' },
    // As in "freule", the closest to the vowel of "bird".
    { text: 'eu', sounds: 'ɜ', penalty: 0.15 },
    ...['ɨ', 'ɯ'].map((sounds): Grapheme => ({ text: 'i', sounds, penalty: 0.15 })),
  ],
  rewrites: [
    // As in "water" and "zo", but "waar" and "zee".
    [`([aou])\\1(?=(?:[sz]j|ch|[bdfghklmnprstvwz])${VOWEL}|$)`, '$1'], [`ee(?=(?:[sz]j|ch|[bdfghklmnprstvwz])${VOWEL})`, 'e'],
    // As in "letter" and "zitten".
    [`${SHORT}([bdfgklmnprst])(?=${VOWEL})`, '$1$1'],
    [SHORT, ''],
  ],
};
