import type { Grapheme, Position, ScriptPack } from '../script-pack.ts';
import { AFTER_W, BARE, BARE_STOP, VOWEL } from './abugida.ts';

// Spelled as Punjabi spells English words: "ਸਕੂਲ", "ਕੰਪਿਊਟਰ", "ਇੰਟਰਨੈੱਟ". Its letters are close to those of Hindi, but
// consonants stand side by side without being joined or marked, and only an r can go below the letter before it.

/** After a stressed short vowel, where a consonant at the end of the word is held longer: "ਬੱਸ". */
const SHORT: Position = '~short';
/** After other vowels that have the round sign for a nasal, as in "ਲੰਡਨ". The rest have a dot: "ਬੈਂਕ". */
const ROUND: Position = '~round';
/** Like SHORT, but with a dot for a nasal. */
const HELD: Position = '~held';
/** After ਯ and ਵ for a j or w, where a vowel has to follow. */
const GLIDE: Position = '~glide';
const OPEN: Position[] = [BARE, BARE_STOP, GLIDE];
const APART: Position[] = ['start', VOWEL, SHORT, ROUND];

const leaves = (text: string): Position => ('ਪਬਕਗ'.includes(text) ? BARE_STOP : BARE);
const letter = (text: string, sounds: string, penalty = 0): Grapheme[] => {
  // The sign of a nasal is the usual one where a letter would do as well: "ਅਕਾਊਂਟ".
  const own = { text, sounds, penalty, unusual: penalty === 0 && 'ਨਮ'.includes(text) ? 1 : 0, leaves: leaves(text) };
  return [
    { ...own, after: ['start', VOWEL, ROUND, AFTER_W, BARE, ...(text === 'ਰ' ? [] : [BARE_STOP])] },
    // As in "ਕ੍ਰਿਕਟ" and "ਬ੍ਰਾਜ਼ੀਲ", but "ਟਰੰਪ".
    ...(text === 'ਰ' ? [{ ...own, text: '੍ਰ', after: [BARE_STOP] }] : []),
    { ...own, after: [SHORT], notAtEnd: true },
    ...('ਪਬਟਡਕਗਸਚ'.includes(text) ? [{ ...own, text: `ੱ${text}`, after: [SHORT], atEnd: true }] : [{ ...own, after: [SHORT], atEnd: true }]),
  ];
};
/** A nasal before a consonant made in the same place is a sign on the vowel. */
const nasal = (text: string, sounds: string, penalty = 0): Grapheme[] => [
  { text: `ੰ${text}`, sounds, after: [SHORT, ROUND], leaves: leaves(text), penalty }, { text: `ਂ${text}`, sounds, after: [VOWEL, AFTER_W], leaves: leaves(text), penalty },
];

const FULL = { full: true };
type Limits = Omit<Grapheme, 'text' | 'sounds' | 'after'>;
const vowel = (alone: string, sign: string, sounds: string, limits: Limits = {}): Grapheme[] => [
  { text: alone, sounds, after: APART, leaves: VOWEL, ...limits }, { text: sign, sounds, after: OPEN, leaves: VOWEL, ...limits },
];
/** Between two ways that sound the same, decides for the usual one. */
const RATHER_NOT = 0.01;
/** Which holds the consonant after it only in a stressed syllable: "ਨੈੱਟ", but "ਮਿਊਜ਼ਿਕ". */
const short = (alone: string, sign: string, sounds: string, unstressed: Position): Grapheme[] => [
  ...vowel(alone, sign, sounds, { ...FULL, notAtEnd: true, unstressed: true, leaves: unstressed }),
  ...vowel(alone, sign, sounds, { ...FULL, length: 'short', notAtEnd: true, leaves: unstressed === ROUND ? SHORT : HELD, penalty: RATHER_NOT }),
  ...vowel(alone, sign, sounds, { ...FULL, length: 'long', notAtEnd: true, leaves: unstressed }),
];

const graphemes: Grapheme[] = [
  ...Object.entries({
    ਪ: 'p', ਬ: 'b', ਟ: 't', ਡ: 'd', ਕ: 'k', ਗ: 'ɡ', ਫ਼: 'f', ਸ: 's', ਜ਼: 'z', ਸ਼: 'ʃ', ਖ਼: 'x', ਹ: 'h', ਚ: 't͡ ʃ', ਜ: 'd͡ ʒ', ਮ: 'm', ਨ: 'n', ਲ: 'l', ਰ: 'r', ਵ: 'v',
  }).flatMap(([text, sounds]) => letter(text, sounds)),
  ...letter('ਵ', 'w').map((one) => ({ ...one, notAtEnd: true, leaves: GLIDE })),
  // As in "ਟੈਲੀਵਿਜ਼ਨ", "ਬਲੂਟੁੱਥ" and "ਮਦਰ".
  ...letter('ਜ਼', 'ʒ', 0.2), ...letter('ਥ', 'θ', 0.2), ...letter('ਦ', 'ð', 0.2),

  ...Object.entries({ ਟ: 't', ਡ: 'd', ਚ: 't͡ ʃ', ਜ: 'd͡ ʒ', ਸ: 's' }).flatMap(([text, sounds]) => nasal(text, `n ${sounds}`)),
  ...Object.entries({ ਪ: 'p', ਬ: 'b' }).flatMap(([text, sounds]) => nasal(text, `m ${sounds}`)),
  ...nasal('ਕ', 'ŋ k'), ...nasal('ਗ', 'ŋ ɡ'), ...nasal('ਗ', 'ŋ', 0.1),
  { text: 'ੰ', sounds: 'ɴ', after: [SHORT, ROUND], leaves: AFTER_W }, { text: 'ਂ', sounds: 'ɴ', after: [VOWEL], leaves: AFTER_W },

  // Each consonant is read with this vowel by itself, or with none: "ਹੋਟਲ".
  ...short('ਅ', '', 'ə', ROUND), ...short('ਅ', '', 'ʌ', ROUND), { text: 'ਅ', sounds: 'ə', after: ['start'], atEnd: true, leaves: VOWEL },
  ...vowel('ਆ', 'ਾ', 'ə', { ...FULL, atEnd: true, penalty: 0.15 }), ...vowel('ਆ', 'ਾ', 'a', FULL),
  ...short('ਇ', 'ਿ', 'ɪ', ROUND), ...vowel('ਈ', 'ੀ', 'i', FULL),
  ...short('ਉ', 'ੁ', 'ʊ', ROUND), { text: 'ਊ', sounds: 'u', ...FULL, after: APART, leaves: VOWEL }, { text: 'ੂ', sounds: 'u', ...FULL, after: OPEN, leaves: ROUND },
  ...vowel('ਏ', 'ੇ', 'e', FULL), ...vowel('ਏ', 'ੇ', 'e j', { only: ['en'] }),
  // The same letter as in "ਬੈਂਕ" and "ਪੈਰਿਸ".
  ...short('ਐ', 'ੈ', 'ɛ', VOWEL), ...vowel('ਐ', 'ੈ', 'ɛ', { ...FULL, atEnd: true }), ...vowel('ਐ', 'ੈ', 'æ', { ...FULL, penalty: 0.05 }),
  ...vowel('ਓ', 'ੋ', 'o', FULL), ...vowel('ਓ', 'ੋ', 'o w', { only: ['en', 'pt'] }), ...vowel('ਔ', 'ੌ', 'ɔ', FULL),

  // The end of a diphthong: "ਟਾਈਮ", "ਹਾਊਸ". Another weak vowel after it needs no letter, as in "ਫ਼ਾਇਰ" and "ਸਾਇੰਸ".
  { text: 'ਈ', sounds: 'j', after: [VOWEL], leaves: VOWEL, penalty: RATHER_NOT }, ...['j ə', 'j ɪ'].map((sounds): Grapheme => ({ text: 'ਇ', sounds, after: [VOWEL], leaves: ROUND, notAtEnd: true })),
  { text: 'ਔਇ', sounds: 'ɔ j', after: APART, leaves: ROUND, notAtEnd: true, unusual: 1 }, { text: 'ੌਇ', sounds: 'ɔ j', after: OPEN, leaves: ROUND, notAtEnd: true, unusual: 1 },
  { text: 'ਊ', sounds: 'w', after: [VOWEL], leaves: VOWEL },
  { text: 'ਯ', sounds: 'j', after: ['start', VOWEL, ROUND, SHORT], leaves: GLIDE, notAtEnd: true },
  // As in "ਕੰਪਿਊਟਰ" and "ਮਿਲੀਅਨ".
  ...['j u', 'j ʊ'].map((sounds): Grapheme => ({ text: 'ਿਊ', sounds, ...FULL, after: OPEN, leaves: VOWEL })),
  { text: 'ੀ', sounds: 'j', after: OPEN, leaves: VOWEL, notAtEnd: true, penalty: 0.05 },

  // For ü and ö, as in "ਮਿਊਨਿਖ਼".
  ...['y', 'j y'].flatMap((sounds): Grapheme[] => [
    { text: 'ਯੂ', sounds, ...FULL, after: APART, leaves: ROUND, penalty: 0.1 }, { text: 'ਿਊ', sounds, ...FULL, after: OPEN, leaves: VOWEL, penalty: 0.1 },
  ]),
  ...vowel('ਏ', 'ੇ', 'ø', { ...FULL, penalty: 0.25 }), ...vowel('ਏ', 'ੇ', 'ɘ', { ...FULL, except: ['en'], penalty: 0.1 }),
];

export const gurmukhiStandard: ScriptPack = {
  lang: 'pa',
  follows: ['e', 'i', 'ir', 'i$'],
  doubled: 'none',
  // What can follow a short vowel can also follow one with a dot for its nasal, except for the round sign.
  graphemes: graphemes.map((one) => (one.after?.includes(SHORT) && !one.text.startsWith('ੰ') ? { ...one, after: [...one.after, HELD] }
    : one.text.startsWith('ਂ') ? { ...one, after: [...one.after!, HELD] } : one)),
  distinct: true,
};
