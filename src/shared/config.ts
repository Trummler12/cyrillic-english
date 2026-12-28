/**
 * Values that shape what a user sees and that are a matter of taste, in one place for tuning.
 * What a user can choose is in `settings.ts`; the weights for comparing sounds are in `engine/phonetics.ts`.
 */

import type { Language, ScriptVariant } from './catalog.ts';

/** Minimum match in percent: what a new pair of dialect and script starts with, and the ends of the slider. */
export const DEFAULT_MATCH = 85;
/**
 * Pairs that start with another one, by script and then by language: how well the sounds of a script fit
 * depends on both. A new language starts with the usual value until it gets its own here.
 */
export const DEFAULT_MATCHES: Readonly<Partial<Record<ScriptVariant, Readonly<Partial<Record<Language, number>>>>>> = {
  // Words with ng or th, such as "քինգ" and "թինք", are just below 85.
  'armenian-eastern': { en: 83, de: 83, it: 83, es: 83, fr: 83, nl: 83, cs: 80, hu: 83, el: 83, bg: 83 },
  // There is no letter for a schwa, so that "the" and "a" are just above 80.
  'bengali-standard': { en: 80, fr: 80, pt: 83, nl: 80, pl: 83, cs: 83, hu: 83, ru: 83, uk: 80, ro: 83 },
  // Words with ng, such as "кинг" and "динг", are just below 85.
  'cyrillic-bulgarian': { en: 83, de: 83, it: 83, es: 83, fr: 83, nl: 83, cs: 80, hu: 83 },
  // For the same reason as Serbian.
  'cyrillic-macedonian': { en: 83, de: 83, it: 83, es: 83, fr: 83, nl: 83, cs: 80, hu: 80 },
  // "за" for "the" and other words with th are just above 82.
  'cyrillic-mongolian': { en: 82, ro: 83 },
  // The usual spellings of ö, ü and ng are just below 85, such as "юба" for "über" and "динг" for "Ding".
  'cyrillic-russian': { de: 83, it: 83, es: 83, fr: 80, nl: 80, cs: 80, hu: 80, bg: 83, ro: 83 },
  // Words with ng, such as "кинг" and "динг", are just below 85.
  'cyrillic-serbian': { en: 83, de: 83, it: 83, es: 83, fr: 83, nl: 83, cs: 80, hu: 80 },
  // The Italian "e" and the Spanish "he" are just below 85 in most scripts, and the French "un" and "que" just above 80.
  'cyrillic-ukrainian': { it: 83, es: 83, fr: 80, nl: 80, cs: 80, hu: 83, ro: 83 },
  // As in Bengali, "the" and "a" are just above 80.
  'devanagari-hindi': { en: 80, it: 83, es: 83, fr: 80, pt: 83, nl: 83, pl: 83, cs: 80, hu: 83, ru: 83, uk: 80, bg: 83, ro: 83 },
  // Words with ng or th, such as "კინგ" and "თინკ", are just below 85.
  'georgian-mkhedruli': { en: 83, de: 83, it: 83, es: 83, fr: 83, nl: 83, cs: 80, hu: 83, el: 83, bg: 83 },
  // Many good spellings are just below 85, such as "δε" for "the", or just above 80, such as "τσάο" for "ciao".
  'greek-modern': { en: 83, it: 80, es: 80, fr: 80, pt: 80, nl: 80, pl: 80, cs: 80, hu: 80, ru: 80, uk: 80, tr: 80, bg: 80, ro: 80, sk: 83, hr: 83 },
  // As in Hindi, "the" and "a" are just above 80.
  'gujarati-standard': { en: 80, it: 83, es: 83, fr: 80, pt: 83, nl: 83, pl: 83, cs: 80, hu: 83, ru: 83, uk: 80, ro: 83 },
  // Korean has no f, v, z or th, so even the usual spellings of such words are far from the original.
  'hangul-korean': { en: 80, de: 80, it: 80, es: 80, fr: 80, pt: 80, nl: 80, pl: 80, cs: 80, hu: 80, ru: 80, uk: 80, el: 80, fi: 80, tr: 80, bg: 80, ro: 83, sk: 80, hr: 80, id: 83 },
  // Every consonant without a vowel gets one, so even the usual spellings of loanwords are far from the English sound.
  'kana-hiragana': { en: 80, de: 80, it: 80, es: 80, fr: 80, pt: 80, nl: 80, pl: 80, cs: 80, hu: 80, ru: 80, uk: 80, el: 83, fi: 82, tr: 80, bg: 80, ro: 80, sk: 80, hr: 80, id: 80 },
  'kana-katakana': { en: 80, de: 80, it: 80, es: 80, fr: 80, pt: 80, nl: 80, pl: 80, cs: 80, hu: 80, ru: 80, uk: 80, el: 83, fi: 82, tr: 80, bg: 80, ro: 80, sk: 80, hr: 80, id: 80 },
  // For the same reason as Telugu.
  'kannada-standard': { en: 80, fr: 80, pt: 83, nl: 80, pl: 83, cs: 80, hu: 80, ru: 83, uk: 80, ro: 83 },
  // As in Bengali, "the" and "a" are just above 80.
  'telugu-standard': { en: 80, fr: 80, pt: 83, nl: 80, pl: 83, cs: 80, hu: 80, ru: 83, uk: 80, ro: 83 },
  // A Thai syllable has one consonant at its end, so even the usual spellings of words with more, such as "ไทม์", are far from the original.
  'thai-standard': { en: 80, de: 80, it: 80, es: 80, fr: 80, pt: 80, nl: 80, pl: 80, cs: 80, hu: 80, ru: 80, uk: 80, el: 80, tr: 83, bg: 80, ro: 83, sk: 80, hr: 83 },
};
/** No pair starts below this, however little is respelled then: too much would be of no use to read. */
export const LOWEST_DEFAULT = 80;
export const LOWEST_MATCH = 70;
export const HIGHEST_MATCH = 95;

/**
 * How much rare letters are favoured: the start value and the end of the slider. Swaps come in one
 * after the other as it rises. For English in Russian Cyrillic: ья for "иа" from 0.3, ц for "тс"
 * from 0.5, ей for "эй" from 0.6 or 0.7, щи for "ши" from 0.8, ы for "и" from 0.9.
 */
export const DEFAULT_RARE = 0.5;
export const MOST_RARE = 1;
export const RARE_STEP = 0.1;
/** How many examples of swaps are shown below that slider. */
export const RARE_EXAMPLES = 3;

/** Strength of a colour in percent: what a new colour starts with, so that it shows at once, and the end of the slider. */
export const SUGGESTED_TINT = 35;
/** Chosen so that text with a contrast of 4.5:1 mostly keeps at least 3:1; see page.spec.ts. */
export const STRONGEST_TINT = 50;
/**
 * How much lighter and more colourful a colour makes dark text, which light pages have. At 0 it
 * hardly shows there. More costs contrast, above all on coloured buttons. Light text is not affected.
 */
export const DARK_TEXT_BOOST = 1.5;

/** A menu with more entries than this is folded, and how many it shows then. */
export const FOLD_ABOVE = 4;
export const SHOWN_WHEN_FOLDED = 3;
