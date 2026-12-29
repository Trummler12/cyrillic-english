import type { Grapheme, Position, ScriptPack } from '../script-pack.ts';
import { AFTER_I, AFTER_W, BARE, BARE_STOP, VOWEL } from './abugida.ts';

// Spelled as Sinhala spells English words: "කම්පියුටර්", "බැංක්", "හවුස්". It has short and long letters for all vowels,
// and one for the a of "bank". Consonants stand side by side with a mark for no vowel, and only an r is joined.

const NO_VOWEL = '්';
/** Joins an r to the letter before, as in "ට්‍රේන්". */
const JOINED_R = `${NO_VOWEL}\u200dර`;
/** After ය and ව for a j or w, only a sign for a vowel can follow. */
const GLIDE: Position = '~glide';
/** After a round vowel, which a ව leads to the next vowel: "නෝවා". After others, it is a ය: "ඉන්දියා". */
const AFTER_U: Position = '~after-u';
/** After a long i or u that is written short, as another vowel has to follow: "මරියා", "ලුයිස්". */
const I_FIRST: Position = '~i-first';
const U_FIRST: Position = '~u-first';
const AFTER_VOWEL: Position[] = [VOWEL, AFTER_I, AFTER_U, AFTER_W];
const OPEN: Position[] = [BARE, BARE_STOP, GLIDE];

const letter = (text: string, sounds: string, penalty = 0): Grapheme[] => {
  const own = { sounds, penalty, leaves: 'පබටඩකගෆතදසෂ'.includes(text) ? BARE_STOP : BARE };
  const within: Grapheme[] = text === 'ර'
    ? [{ ...own, text: NO_VOWEL + text, after: [BARE] }, { ...own, text: JOINED_R, after: [BARE_STOP] }]
    : [{ ...own, text: NO_VOWEL + text, after: [BARE, BARE_STOP] }];
  return [{ ...own, text, after: ['start', ...AFTER_VOWEL] } as Grapheme, ...within]
    .flatMap((one) => [{ ...one, notAtEnd: true }, { ...one, text: one.text + NO_VOWEL, atEnd: true }]);
};

const FULL = { full: true };
type Limits = Omit<Grapheme, 'text' | 'sounds' | 'after'>;
/** A vowel as a letter at the start of a word and as a sign after a consonant. Another vowel is led to it by a consonant. */
const vowel = (alone: string, sign: string, sounds: string, limits: Limits = {}): Grapheme[] => [
  { text: alone, sounds, after: ['start'], leaves: VOWEL, ...limits },
  { text: sign, sounds, after: OPEN, leaves: VOWEL, ...limits },
  { text: `ය${sign}`, sounds, after: [AFTER_I, I_FIRST], leaves: VOWEL, ...limits },
  { text: `ය${sign}`, sounds, after: [VOWEL], leaves: VOWEL, ...limits, penalty: (limits.penalty ?? 0) + 0.05 },
  { text: `ව${sign}`, sounds, after: [AFTER_U, U_FIRST], leaves: VOWEL, ...limits, penalty: (limits.penalty ?? 0) + 0.05 },
];
/** An i is led by a ය after any vowel, as in "ගෝයිං". */
const front = (...args: Parameters<typeof vowel>): Grapheme[] => vowel(...args)
  .map((one) => (one.text.startsWith('ව') ? { ...one, text: one.text.replace('ව', 'ය') } : one));
const ROUND = { ...FULL, leaves: AFTER_U };
const FRONT = { ...FULL, leaves: AFTER_I };

const graphemes: Grapheme[] = [
  ...Object.entries({
    ප: 'p', බ: 'b', ට: 't', ඩ: 'd', ක: 'k', ග: 'ɡ', ෆ: 'f', ස: 's', ෂ: 'ʃ', ඛ: 'x', හ: 'h', ච: 't͡ ʃ', ජ: 'd͡ ʒ', ම: 'm', න: 'n', ල: 'l', ර: 'r', ව: 'v',
  }).flatMap(([text, sounds]) => letter(text, sounds)),
  // There is no z, zh or th: "මියුසික්", "ටෙලිවිෂන්", "තෑන්ක්ස්".
  ...letter('ස', 'z', 0.2), ...letter('ෂ', 'ʒ', 0.2), ...letter('ත', 'θ', 0.2), ...letter('ද', 'ð', 0.2),
  // As in "බැංක්" and "පාකිං", also for the end of a vowel through the nose. Where a vowel follows, it needs a letter for one: "සිංගර්".
  { text: 'ං', sounds: 'ŋ', after: AFTER_VOWEL, leaves: AFTER_W }, { text: 'ං', sounds: 'ɴ', after: AFTER_VOWEL, leaves: AFTER_W },
  { text: 'ංග', sounds: 'ŋ', after: AFTER_VOWEL, leaves: BARE, notAtEnd: true, penalty: 0.2 },

  // Each consonant is read with this vowel by itself: "බස්", "පවර්", but "කැමරා" at the end.
  ...vowel('අ', '', 'ə', { ...FULL, notAtEnd: true }), ...vowel('අ', '', 'a', { ...FULL, length: 'short', notAtEnd: true }),
  { text: 'අ', sounds: 'ə', ...FULL, after: ['start'], leaves: VOWEL, atEnd: true },
  ...vowel('ආ', 'ා', 'ə', { ...FULL, atEnd: true, penalty: 0.1 }), ...vowel('ආ', 'ා', 'a', { ...FULL, penalty: 0.01 }),
  ...vowel('ඇ', 'ැ', 'æ', { ...FULL, penalty: 0.01 }),
  ...['i', 'ɪ'].flatMap((sounds) => front('ඉ', 'ි', sounds, { ...FRONT, length: 'short' })), ...front('ඊ', 'ී', 'i', { ...FULL, leaves: AFTER_W, length: 'long' }), ...front('ඉ', 'ි', 'i', { ...FULL, leaves: I_FIRST, length: 'long', notAtEnd: true }),
  ...['u', 'ʊ'].flatMap((sounds) => vowel('උ', 'ු', sounds, { ...ROUND, length: 'short' })), ...vowel('ඌ', 'ූ', 'u', { ...FULL, leaves: AFTER_W, length: 'long' }), ...vowel('උ', 'ු', 'u', { ...FULL, leaves: U_FIRST, length: 'long', notAtEnd: true }),
  ...['e', 'ɛ'].flatMap((sounds) => [
    ...vowel('එ', 'ෙ', sounds, { ...FULL, length: 'short', notAtEnd: true }), ...vowel('ඒ', 'ේ', sounds, { ...FULL, length: 'long' }),
    ...vowel('ඒ', 'ේ', sounds, { ...FULL, length: 'short', atEnd: true }),
  ]),
  ...vowel('ඒ', 'ේ', 'e j', { only: ['en'], leaves: AFTER_I }),
  ...['o', 'ɔ'].flatMap((sounds) => [
    ...vowel('ඔ', 'ො', sounds, { ...ROUND, length: 'short', notAtEnd: true }), ...vowel('ඕ', 'ෝ', sounds, { ...ROUND, length: 'long' }),
    ...vowel('ඕ', 'ෝ', sounds, { ...ROUND, length: 'short', atEnd: true }),
  ]),
  ...vowel('ඕ', 'ෝ', 'o w', { only: ['en', 'pt'], leaves: AFTER_U }),

  // As in "යෝර්ක්" and "ෆයර්", but "ටයිම්" and "බොයි"; and "මිලියන්".
  { text: 'ය', sounds: 'j', after: ['start', VOWEL, AFTER_I, AFTER_U], leaves: GLIDE, notAtEnd: true },
  { text: 'යි', sounds: 'j', after: [VOWEL, AFTER_U], leaves: AFTER_W },
  { text: 'ිය', sounds: 'j', after: [BARE, BARE_STOP], leaves: GLIDE, notAtEnd: true },
  // The vowel is short in "මියුසික්", but not in "යූටියුබ්".
  { text: 'ියු', sounds: 'j u', ...ROUND, after: [BARE, BARE_STOP] },
  // As in "නෙට්වර්ක්" and "පවර්", but "හවුස්" and "නව්".
  { text: 'ව', sounds: 'w', after: ['start', VOWEL, AFTER_I, AFTER_W], leaves: GLIDE, notAtEnd: true },
  { text: `${NO_VOWEL}ව`, sounds: 'w', after: [BARE, BARE_STOP], leaves: GLIDE, notAtEnd: true },
  { text: 'වු', sounds: 'w', after: [VOWEL, AFTER_I, AFTER_U], leaves: AFTER_W, notAtEnd: true, penalty: 0.01 },
  { text: `ව${NO_VOWEL}`, sounds: 'w', after: [VOWEL, AFTER_I, AFTER_U], leaves: AFTER_W, atEnd: true },

  // For ü and ö, as in "මියුනික්".
  ...['y', 'j y'].flatMap((sounds): Grapheme[] => [
    { text: 'යු', sounds, ...ROUND, after: ['start', VOWEL, AFTER_I, AFTER_U], penalty: 0.1 }, { text: 'ියු', sounds, ...ROUND, after: [BARE, BARE_STOP], penalty: 0.1 },
  ]),
  ...vowel('ඕ', 'ෝ', 'ø', { ...ROUND, length: 'long', penalty: 0.25 }), ...vowel('ඔ', 'ො', 'ø', { ...ROUND, length: 'short', penalty: 0.25 }),
  ...vowel('එ', 'ෙ', 'ɘ', { ...FULL, except: ['en'], notAtEnd: true, penalty: 0.1 }), ...vowel('ඒ', 'ේ', 'ɘ', { ...FULL, except: ['en'], atEnd: true, penalty: 0.1 }),
];

export const sinhalaStandard: ScriptPack = {
  lang: 'si',
  doubled: 'none',
  graphemes,
  distinct: true,
};
