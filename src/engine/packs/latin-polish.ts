import type { Grapheme, Position, ScriptPack } from '../script-pack.ts';
import { LATIN_NG, LATIN_TH, letters, softLetters, softWith, zAs } from './latin.ts';

/** After these, an i would change the consonant, so that y and j take its place: "city" is "syty". */
const SIBILANT: Position = 'hard';
const AFTER_CONSONANT: Position[] = ['consonant'];
const NOT_CONSONANT: Position[] = ['start', 'vowel'];
const VOWELS = { a: 'a', e: 'ɛ', o: 'ɔ', u: 'u' };
/** As in "książka" and "część". */
const NASAL = { ą: 'ɔ ɴ', ę: 'ɛ ɴ' };

/** Soft consonants have an acute, but an i before vowels: "koń", "nie", "nić". */
const soft = (accented: string, plain: string, sound: string): Grapheme[] => [
  // The mark is only for where no vowel follows.
  { text: accented, sounds: sound, leaves: 'soft', atEnd: true },
  { text: accented, sounds: sound, leaves: 'soft', notAtEnd: true, penalty: 0.01 },
  { text: `${plain}i`, sounds: `${sound} i` },
  { text: `${plain}y`, sounds: `${sound} ɨ` },
  ...Object.entries({ ...VOWELS, ...NASAL }).map(([vowel, sounds]): Grapheme => ({ text: `${plain}i${vowel}`, sounds: `${sound} ${sounds}` })),
];

export const latinPolish: ScriptPack = {
  lang: 'pl-Latn',
  follows: ['a$'],
  // The place in a word decides between the letters that sound alike.
  distinct: true,
  doubled: 'single',
  example: 'ąłż',
  additions: { es: zAs('s') },
  graphemes: [
    ...letters({ p: 'p', b: 'b', t: 't', d: 'd', k: 'k', g: 'ɡ', f: 'f', w: 'v', ch: 'x', h: 'h', m: 'm', n: 'n', l: 'l', r: 'r' }),
    ...letters({ s: 's', z: 'z', c: 't͡ s', dz: 'd͡ z', sz: 'ʂ', ż: 'ʐ', cz: 't͡ ʂ', dż: 'd͡ ʐ' }, { leaves: SIBILANT }),
    ...soft('ś', 's', 'ɕ'), ...soft('ź', 'z', 'ʑ'), ...soft('ć', 'c', 't͡ ɕ'), ...soft('dź', 'dz', 'd͡ ʑ'), ...['ɲ', 'n ʝ', 'n ʲ'].flatMap((sound) => soft('ń', 'n', sound)),
    // As in "familia", "tiara" and "Diana".
    ...softLetters({ l: 'l', t: 't', d: 'd' }).map((one) => ({ ...one, penalty: 0.01 })),
    ...(['l', 't', 'd'] as const).flatMap((sound) => Object.entries(VOWELS).flatMap(([vowel, sounds]) => softWith(sound, `${sound}i${vowel}`, sounds))),
    ...LATIN_TH,
    ...LATIN_NG,
    // As in "łikend" and "hałs", the way Polish books spell out English words.
    { text: 'ł', sounds: 'w' },

    ...letters(VOWELS),

    ...letters(NASAL),
    { text: 'y', sounds: 'ɨ', after: [...AFTER_CONSONANT, SIBILANT, 'soft'] },
    { text: 'i', sounds: 'i', after: [...AFTER_CONSONANT, ...NOT_CONSONANT], full: true },
    { text: 'y', sounds: 'i', after: [SIBILANT], penalty: 0.1, full: true },
    { text: 'y', sounds: 'ɯ', penalty: 0.1 },
    // Not only in endings, as in "komputer".
    { text: 'e', sounds: 'ə', penalty: 0.15 },
    { text: 'e', sounds: 'ɜ', penalty: 0.15 },
    { text: 'e', sounds: 'ø', penalty: 0.2 },
    // As in "Miler" and "Zyrych".
    { text: 'i', sounds: 'y', after: AFTER_CONSONANT, penalty: 0.2 },
    { text: 'y', sounds: 'y', after: [SIBILANT], penalty: 0.2 },
    { text: 'i', sounds: 'y', after: NOT_CONSONANT, penalty: 0.2 },

    { text: 'j', sounds: 'j', after: [...NOT_CONSONANT, SIBILANT, 'soft'] },
    // As in "pies", "biuro" and "radio", but "misja".
    { text: 'i', sounds: 'j', after: AFTER_CONSONANT, joins: true },
  ],
};
