import type { Grapheme, Position, ScriptPack } from '../script-pack.ts';
import { FRONT, HARD, hardAndFront, LATIN_TH, letters, SHARP, softLetters } from './latin.ts';

const PLAIN: Position[] = ['start', 'vowel', 'consonant', 'soft'];

export const latinPortuguese: ScriptPack = {
  lang: 'pt-Latn',
  follows: ['a$'],
  // The place in a word decides between the letters that sound alike.
  distinct: true,
  doubled: 'none',
  example: 'ãçh',
  graphemes: ([
    ...letters({ p: 'p', b: 'b', t: 't', d: 'd', f: 'f', v: 'v', z: 'z', ch: 'ʃ', j: 'ʒ', tch: 't͡ ʃ', dj: 'd͡ ʒ', ts: 't͡ s', m: 'm', n: 'n', l: 'l' }),
    { text: 's', sounds: 's', notAfter: ['vowel', FRONT] }, { text: `s${SHARP}`, sounds: 's', after: ['vowel'] },
    { text: 's', sounds: 'θ', penalty: 0.15, only: ['es'], notAfter: ['vowel', FRONT] }, { text: `s${SHARP}`, sounds: 'θ', penalty: 0.15, only: ['es'], after: ['vowel'] },
    ...hardAndFront({ k: ['c', 'qu'], g: ['g', 'gu'] }),
    { text: 'r', sounds: 'r' },
    // An r at the start is an h, as in "Rio", and an rr within: "râguebi", "carro".
    { text: 'r', sounds: 'h', after: ['start'], penalty: 0.1 }, { text: 'rr', sounds: 'h', after: ['vowel'], penalty: 0.1 }, { text: 'h', sounds: 'h', penalty: 0.12 },
    { text: 'r', sounds: 'x', after: ['start'], penalty: 0.1 }, { text: 'rr', sounds: 'x', after: ['vowel'], penalty: 0.1 },
    ...softLetters({ n: 'nh', l: 'lh' }).map((one): Grapheme => ({ ...one, notAtEnd: true })),
    ...LATIN_TH,
    // As in "irmã", but "bom" and "sim".
    { text: 'ã', sounds: 'a ɴ', atEnd: true, after: [...PLAIN, HARD] }, { text: 'm', sounds: 'ɴ', atEnd: true }, { text: 'n', sounds: 'ɴ', notAtEnd: true },
    ...letters({ ão: 'a w ɴ', ãe: 'a j ɴ', em: 'e j ɴ', õe: 'o j ɴ' }, { atEnd: true, after: [...PLAIN] }),
    // As in "quando", but "cueca".
    ...letters({ qua: 'k w a', quo: 'k w o' }),
    // As in "uísque" and "mau".
    { text: 'u', sounds: 'w', after: [...PLAIN, HARD], leaves: 'consonant' },

    ...letters({ a: 'a', o: 'o', u: 'u' }, { after: [...PLAIN, HARD], full: true }),
    { text: 'ó', sounds: 'ɔ', after: [...PLAIN, HARD], length: 'long', penalty: 0.02 },
    ...letters({ e: 'e', i: 'i' }, { after: [...PLAIN, FRONT], full: true }),
    { text: 'e', sounds: 'ə', after: [...PLAIN, FRONT], penalty: 0.15 },
    { text: 'e', sounds: 'ɜ', after: [...PLAIN, FRONT], penalty: 0.15 },
    { text: 'e', sounds: 'ø', after: [...PLAIN, FRONT], penalty: 0.2 },
    ...['ɨ', 'ɯ', 'y'].map((sounds): Grapheme => ({ text: 'i', sounds, after: [...PLAIN, FRONT], penalty: 0.2 })),
    { text: 'i', sounds: 'j', after: [...PLAIN, FRONT], leaves: 'consonant', joins: true },
  ] satisfies Grapheme[]).map((one: Grapheme) => (one.after || one.notAfter ? one : { ...one, notAfter: [FRONT] })),
  rewrites: [[`s${SHARP}(?=[aeiouãáéíóú])`, 'ss'], [SHARP, '']],
};
