import type { Grapheme, Position, ScriptPack } from '../script-pack.ts';
import { LATIN_NG, LATIN_TH, letters, softLetters } from './latin.ts';

/** After a c or g that has its own sound before an a, o or u only. */
const HARD: Position = 'hard';
/** After a qu or gu, which only stands before an e or i. */
const FRONT: Position = '~front';
const PLAIN: Position[] = ['start', 'vowel', 'consonant', 'soft'];

export const latinSpanish: ScriptPack = {
  lang: 'es-Latn',
  follows: ['a$'],
  // The place in a word decides between the letters that sound alike.
  distinct: true,
  doubled: 'none',
  example: 'ñqu',
  graphemes: ([
    ...letters({ p: 'p', b: 'b', t: 't', d: 'd', f: 'f', s: 's', ch: 't͡ ʃ', j: 'x', m: 'm', n: 'n', l: 'l' }),
    ...letters({ c: 'k', g: 'ɡ' }, { leaves: HARD }),
    ...letters({ qu: 'k', gu: 'ɡ' }, { leaves: FRONT }),
    // An r at the start is rolled as well, and a single one elsewhere is short.
    { text: 'r', sounds: 'r' },
    ...softLetters({ n: 'ñ', l: 'll' }).map((one): Grapheme => ({ ...one, notAtEnd: true })),
    ...LATIN_TH.filter(({ text }) => text === 'd'),
    ...LATIN_NG,
    // No sound of Spanish, but known from "show" and "sushi".
    { text: 'sh', sounds: 'ʃ', penalty: 0.05 },
    { text: 'v', sounds: 'v', penalty: 0.1 },
    { text: 'z', sounds: 'z', penalty: 0.15 },
    { text: 'ts', sounds: 't͡ s' },
    // As in "Jorge" and "yate".
    { text: 'j', sounds: 'h', penalty: 0.05 },
    { text: 'y', sounds: 'd͡ ʒ', penalty: 0.2 },
    { text: 'y', sounds: 'ʒ', penalty: 0.2 },
    // As in "zapato", "cena" and "ciudad".
    { text: 'z', sounds: 'θ' },
    ...letters({ ce: 'θ ɛ', ci: 'θ i' }),
    { text: 'ci', sounds: 'θ j', leaves: 'consonant' },
    // As in "web", but "agua" and "auto".
    { text: 'w', sounds: 'w', after: ['start'] },
    { text: 'u', sounds: 'w', leaves: 'consonant', after: ['consonant', 'vowel', HARD] },

    ...letters({ a: 'a', o: 'ɔ', u: 'u' }, { after: [...PLAIN, HARD], full: true }),
    ...letters({ e: 'ɛ', i: 'i' }, { after: [...PLAIN, FRONT], full: true }),
    { text: 'e', sounds: 'ə', after: [...PLAIN, FRONT], penalty: 0.15 },
    { text: 'e', sounds: 'ɜ', after: [...PLAIN, FRONT], penalty: 0.15 },
    { text: 'e', sounds: 'ø', after: [...PLAIN, FRONT], penalty: 0.2 },
    ...['ɨ', 'ɯ', 'y'].map((sounds): Grapheme => ({ text: 'i', sounds, after: [...PLAIN, FRONT], penalty: 0.2 })),
    // As in "yo" and "hoy", but "aire" and "tiempo".
    { text: 'y', sounds: 'j', after: ['start'] },
    { text: 'y', sounds: 'j', after: ['vowel'], atEnd: true },
    { text: 'i', sounds: 'j', after: ['vowel'], notAtEnd: true, leaves: 'consonant' },
    { text: 'i', sounds: 'j', after: ['consonant', FRONT], joins: true, leaves: 'consonant' },
    ...letters({ ya: 'j a', ye: 'j ɛ', yo: 'j ɔ', yu: 'j u' }, { after: ['vowel'] }),
  ] satisfies Grapheme[]).map((one: Grapheme) => (one.after ? one : { ...one, notAfter: [FRONT] })),
};
