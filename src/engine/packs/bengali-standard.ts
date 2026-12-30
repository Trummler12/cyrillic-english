import type { Grapheme, Position, ScriptPack } from '../script-pack.ts';
import { AFTER_I, AFTER_W, ANY_BARE, APART, BARE, VOWEL, vowel } from './abugida.ts';

// Spelled as Bengali spells English words: "কম্পিউটার", "ব্যাংক", "উইকেন্ড". Loanwords have only the short i and u.

/**
 * What is joined to a consonant inside a word. Bengali joins far less than Hindi: "ওয়াল্ট" and "মাস্টার", but
 * "মাইক্রোসফট", "পেনসিলভেনিয়া" and "ওয়েবসাইট". At the start of a word, everything is joined.
 */
const JOINED: readonly (readonly [string, string])[] = [
  ['র', 'পবটডকগফসশখচজমনলভথদ'], ['ন', 'টডথদ'], ['ম', 'পব'], ['ল', 'টডপম'], ['সশখ', 'টকপচ'], ['কপ', 'টসরল'], ['ফ', 'রল'], ['বগটডথদভহচজঙ', 'র'],
];
/** After such a consonant inside a word, whose vowel is still open. Those that join alike share one, as each costs time. */
const after = (text: string): Position => `~bare-${JOINED.findIndex(([first]) => first.includes(text))}`;
const INSIDE = JOINED.map(([first]) => after(first[0]!));
/** Where a letter stands beside the one before it. */
const apartFrom = (text: string): Position[] => JOINED.filter(([, next]) => !next.includes(text)).map(([first]) => after(first[0]!));
const letter = (text: string, sounds: string, penalty = 0): Grapheme[] => {
  const joined = JOINED.filter(([, next]) => next.includes(text)).map(([first]) => after(first[0]!));
  // For n before ch and j, see ঞ below.
  const apart = apartFrom(text).filter((one) => !(one === after('ন') && /͡ [ʃʒ]/.test(sounds)));
  const own = { sounds, penalty, leaves: after(text) };
  return [
    { ...own, text, after: ['start'], leaves: BARE }, { ...own, text, after: AFTER_VOWEL }, { ...own, text: `্${text}`, after: [BARE, ...joined] },
    // An s or z of its own at the end is joined after n only: "ডান্স", but "গেটস".
    ...(text === 'স' ? [{ ...own, text: '্স', after: [after('ন')], atEnd: true }, { ...own, text, after: [after('ন')], notAtEnd: true }, { ...own, text, after: apart.filter((one) => one !== after('ন')) }] : [{ ...own, text, after: apart }]),
  ];
};
/** After a vowel, where a consonant can stand. */
const AFTER_VOWEL: Position[] = [VOWEL, AFTER_I, AFTER_W];

/** After য় for a j or w, only a sign for a vowel can follow. */
const GLIDE: Position = '~glide';
/** Between two ways that sound the same, decides for the usual one. */
const RATHER_NOT = 0.01;
const FULL = { full: true };
/** A vowel that is joined to an i before it with a y, as in "ইন্ডিয়া" and "ভিয়েনা". */
const joined = (letters: string, sign: string, sounds: string, limits: Partial<Grapheme> = {}): Grapheme[] => [
  ...vowel(letters, sign, sounds, { ...FULL, ...limits, notAfter: [AFTER_I] }),
  { text: `য়${sign}`, sounds, ...FULL, ...limits, after: [AFTER_I], leaves: VOWEL },
];

const graphemes: Grapheme[] = [
  ...Object.entries({
    প: 'p', ব: 'b', ট: 't', ড: 'd', ক: 'k', গ: 'ɡ', ফ: 'f', স: 's', শ: 'ʃ', খ: 'x', হ: 'h', চ: 't͡ ʃ', জ: 'd͡ ʒ', ম: 'm', ন: 'n', ল: 'l', র: 'r', ভ: 'v',
  }).flatMap(([text, sounds]) => letter(text, sounds)),
  // There is no z, th or zh: "মিউজিক", "থ্যাংক", "টেলিভিশন".
  ...letter('জ', 'z', 0.2), ...letter('জ', 'ʒ', 0.2), ...letter('থ', 'θ', 0.2), ...letter('দ', 'ð', 0.2),
  // As in "মোৎসার্ট". The ৎ never has a vowel, so nothing is joined to it.
  { text: 'ৎস', sounds: 't͡ s', after: ['start', ...AFTER_VOWEL, ...ANY_BARE], leaves: after('স') },
  // The sign for a vowel through the nose.
  { text: 'ঁ', sounds: 'ɴ', after: AFTER_VOWEL, leaves: AFTER_W },
  // As in "ব্যাংক", "কিং" and "হাঙ্গেরি". A ং never has a vowel, so the letter for it is another one.
  { text: 'ংক', sounds: 'ŋ k', after: AFTER_VOWEL, leaves: after('ক') }, { text: 'ঙ্গ', sounds: 'ŋ ɡ', after: AFTER_VOWEL, leaves: after('গ') },
  // The n has a letter of its own there, as in "অ্যাঞ্জেলেস" and "লাঞ্চ".
  { text: 'ঞ্জ', sounds: 'n d͡ ʒ', after: AFTER_VOWEL, leaves: after('জ') }, { text: 'ঞ্চ', sounds: 'n t͡ ʃ', after: AFTER_VOWEL, leaves: after('চ') },
  { text: 'ং', sounds: 'ŋ', after: AFTER_VOWEL, leaves: AFTER_W, penalty: RATHER_NOT }, { text: 'ঙ', sounds: 'ŋ', after: AFTER_VOWEL, leaves: after('ঙ'), notAtEnd: true, penalty: 2 * RATHER_NOT },

  // Each consonant is read with this vowel by itself, but not at the end of a word: "অফিস", "বল".
  ...joined('অ', '', 'ɔ', { notAtEnd: true }),
  ...joined('আ', 'া', 'a'),
  // As in "কাপ", "সার্ফ" and "কম্পিউটার".
  ...joined('আ', 'া', 'ʌ', { penalty: 0.1 }), ...joined('আ', 'া', 'ə', { penalty: 0.19 }), ...joined('আ', 'া', 'ɜ', { penalty: 0.2 }),
  ...['i', 'ɪ'].flatMap((sounds) => vowel('ই', 'ি', sounds, { ...FULL, leaves: AFTER_I })),
  ...['u', 'ʊ'].flatMap((sounds) => vowel('উ', 'ু', sounds, FULL)),
  ...joined('এ', 'ে', 'e'), ...joined('এ', 'ে', 'ɛ'), ...joined('এ', 'ে', 'e j', { full: false, only: ['en'] }),
  // As in "অ্যাপ" and "ব্যাংক".
  ...vowel('অ্যা', '্যা', 'æ', { ...FULL, notAfter: [AFTER_I], penalty: RATHER_NOT }), { text: 'য়া', sounds: 'æ', ...FULL, after: [AFTER_I], leaves: VOWEL, penalty: 0.15 }, { text: 'া', sounds: 'æ', ...FULL, after: [GLIDE], leaves: VOWEL, penalty: 0.15 },
  // After র, the sign needs a joiner, or the র would move above the next letter.
  { text: 'র\u200d্যা', sounds: 'r æ', ...FULL, after: ['start', ...AFTER_VOWEL, ...apartFrom('র')], leaves: VOWEL },
  // As in "স্টেশন" and "মিলিয়ন".
  { text: 'ন', sounds: 'ə n', after: ANY_BARE, leaves: after('ন'), penalty: 0.18 }, { text: 'য়ন', sounds: 'ə n', after: [AFTER_I], leaves: after('ন'), penalty: 0.18 },
  ...vowel('ও', 'ো', 'o', FULL), ...vowel('ও', 'ো', 'o w', { only: ['en', 'pt'] }), ...vowel('ও', 'ো', 'ɞ w', { penalty: 0.1 }),

  // The end of a diphthong, as in "টাইম", "হাউস" and "বয়".
  { text: 'ই', sounds: 'j', after: [VOWEL], leaves: VOWEL, penalty: RATHER_NOT }, { text: 'উ', sounds: 'w', after: [VOWEL], leaves: AFTER_W },
  { text: 'ই', sounds: 'j ɪ', after: [VOWEL], leaves: VOWEL }, { text: 'ই', sounds: 'j i', after: [VOWEL], leaves: VOWEL },
  ...vowel('অয়', 'য়', 'ɔ j', { atEnd: true }),

  // As in "ইয়র্ক", "ফায়ার" and "মিলিয়ন"; and "ইউটিউব".
  { text: 'ইয়', sounds: 'j', after: ['start'], leaves: GLIDE, notAtEnd: true, penalty: 0.09 },
  { text: 'য়', sounds: 'j', after: [VOWEL], leaves: GLIDE, notAtEnd: true },
  { text: 'িয়', sounds: 'j', after: ANY_BARE, leaves: GLIDE, notAtEnd: true },
  ...['j u', 'j ʊ'].flatMap((sounds) => vowel('ইউ', 'িউ', sounds, FULL)),
  ...vowel('ই', 'ি', 'j i', { ...FULL, leaves: AFTER_I, penalty: 0.08 }),

  // At the start of a word and after k, the w has a sign, and elsewhere a letter: "কোয়েশ্চেন", but "নরওয়ে".
  // As in "ওয়াটার" and "নেটওয়ার্ক", "কোয়েশ্চেন", "উইকেন্ড" and "কুইন", "হলিউড".
  { text: 'ওয়', sounds: 'w', after: [...APART, ...INSIDE.filter((one) => one !== after('ক'))], leaves: GLIDE, notAtEnd: true, penalty: 0.09 },
  { text: 'োয়', sounds: 'w', after: [BARE, after('ক')], leaves: GLIDE, notAtEnd: true },
  ...['i', 'ɪ'].flatMap((i) => vowel('উই', 'ুই', `w ${i}`, { ...FULL, leaves: AFTER_I })),
  ...['u', 'ʊ'].flatMap((u) => vowel('উ', 'ু', `w ${u}`, { ...FULL, penalty: 0.08 })),

  // For ü and ö, as in "মিউনিখ" and "কোলন".
  ...['y', 'j y'].flatMap((sounds) => vowel('ইউ', 'িউ', sounds, { ...FULL, penalty: 0.2 })), ...vowel('ও', 'ো', 'ø', { ...FULL, penalty: 0.25 }),
  ...joined('এ', 'ে', 'ɘ', { except: ['en'], penalty: 0.1 }),
];

export const bengaliStandard: ScriptPack = {
  lang: 'bn',
  follows: ['a', 'ar', 'e', 'i', 'ir', 'i$', 'or'],
  doubled: 'single',
  // Signs for vowels follow any consonant, and also a য়, except the one of "ব্যাংক".
  graphemes: graphemes.map((one) => (one.after?.includes(ANY_BARE[1]!) ? { ...one, after: [...one.after.filter((position) => !ANY_BARE.includes(position)), BARE, ...INSIDE, ...(one.after === ANY_BARE && !one.text.startsWith('্') && one.leaves !== GLIDE ? [GLIDE] : [])] } : one)),
  distinct: true,
};
