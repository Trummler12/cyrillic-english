import type { Grapheme, Position, ScriptPack } from '../script-pack.ts';
import { FRONT, HARD, hardAndFront, LATIN_TH, letters, SHARP, softLetters } from './latin.ts';

/** After the second part of a diphthong, an s stands between vowels as well: "haousse". */
const GLIDE: Position = '~glide';
const PLAIN: Position[] = ['start', 'vowel', 'consonant', 'soft', GLIDE];
/** Left by the n of a nasal vowel, as opposed to one that is heard. It is never shown. */
const NASAL = '\u0303';
const VOWEL = '[aeiouyàâéèêïôû]';

export const latinFrench: ScriptPack = {
  lang: 'fr-Latn',
  follows: ['a$'],
  // The place in a word decides between the letters that sound alike.
  distinct: true,
  doubled: 'none',
  example: 'éèç',
  graphemes: ([
    ...letters({ p: 'p', b: 'b', t: 't', d: 'd', f: 'f', v: 'v', z: 'z', ch: 'ʃ', j: 'ʒ', tch: 't͡ ʃ', dj: 'd͡ ʒ', ts: 't͡ s', m: 'm', n: 'n', l: 'l', r: 'r' }),
    ...['s', 'θ'].flatMap((sounds): Grapheme[] => [
      { text: 's', sounds, notAfter: ['vowel', GLIDE, FRONT] }, { text: `s${SHARP}`, sounds, after: ['vowel', GLIDE] },
    ].map((one) => (sounds === 'θ' ? { ...one, penalty: 0.15, only: ['es'] } : one) as Grapheme)),
    ...hardAndFront({ k: ['c', 'qu'], g: ['g', 'gu'] }),
    ...softLetters({ n: 'gn' }), ...softLetters({ l: 'li' }),
    ...LATIN_TH,
    { text: 'r', sounds: 'x', penalty: 0.1 },
    // Silent in French, but known from other languages.
    { text: 'h', sounds: 'h', penalty: 0.05 },
    // As in "blanc", "bon" and "vin".
    ...letters({ [`an${NASAL}`]: 'a ɴ', [`on${NASAL}`]: 'ɔ ɴ', [`un${NASAL}`]: 'œ ɴ' }, { after: [...PLAIN, HARD] }),
    ...letters({ [`in${NASAL}`]: 'ɛ ɴ', [`ien${NASAL}`]: 'j ɛ ɴ' }, { after: [...PLAIN, FRONT] }),
    // As in "ouest" and "caoutchouc".
    { text: 'ou', sounds: 'w', after: [...PLAIN, HARD], strict: true, leaves: GLIDE },
    { text: 'oi', sounds: 'w a', after: [...PLAIN, HARD], strict: true },
    { text: 'o', sounds: 'o w', after: [...PLAIN, HARD], strict: true },

    ...letters({ a: 'a', o: 'ɔ', ou: 'u', u: 'y' }, { after: [...PLAIN, HARD], full: true }),
    { text: 'o', sounds: 'o', after: [...PLAIN, HARD], full: true },
    ...letters({ é: 'e', è: 'ɛ' }, { after: [...PLAIN, FRONT] }),
    { text: 'i', sounds: 'i', after: ['start', 'consonant', 'soft', GLIDE, FRONT], full: true }, { text: 'ï', sounds: 'i', after: ['vowel'], full: true },
    { text: 'eu', sounds: 'ø', after: [...PLAIN, FRONT] },
    { text: 'eu', sounds: 'ə', after: [...PLAIN, FRONT], penalty: 0.05 },
    { text: 'eu', sounds: 'ɜ', after: [...PLAIN, FRONT], penalty: 0.1 },
    ...['ɨ', 'ɯ'].map((sounds): Grapheme => ({ text: 'i', sounds, after: ['start', 'consonant', 'soft', GLIDE, FRONT], penalty: 0.2 })),
    // As in "yeux", "bien" and "maïs".
    { text: 'y', sounds: 'j', after: ['start'] },
    { text: 'ï', sounds: 'j', after: ['vowel'], leaves: GLIDE },
    { text: 'i', sounds: 'j', after: ['consonant', 'soft', GLIDE, FRONT], leaves: 'consonant', joins: true, penalty: 0.005 },
  ] satisfies Grapheme[]).map((one: Grapheme) => (one.after || one.notAfter ? one : { ...one, notAfter: [FRONT] })),
  rewrites: [
    // As in "poisson", but "poison".
    [`s${SHARP}(?=${VOWEL}|$)`, 'ss'], [SHARP, ''],
    // Without a silent e, the last consonant would be silent itself: "catte", "laque", "vague".
    ['c$', 'que'], ['g$', 'gue'], ['([aouy])t$', '$1tte'], ['([bdfglmnprstvzj]|ch)$', '$1e'],
    // Nor would an n or m be heard before a consonant: "ouinnteure" for "winter".
    [`(?<=${VOWEL})n(?=[bdfjlprstvz])`, 'nn'], [`(?<=${VOWEL})m(?=[bp])`, 'mm'],
    [NASAL, ''],
  ],
};
