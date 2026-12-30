import { DEFAULT_MATCH } from './config.ts';
import defaultMatches from './default-matches.json' with { type: 'json' };

// One entry per line, so that branches which add different ones are easy to merge.
const languages = {
  en: ['en-us', 'en-gb', 'en-au', 'en-nz', 'en-sct'],
  de: ['de-de'],
  it: ['it-it'],
  es: ['es-es', 'es-419'],
  fr: ['fr-fr'],
  pt: ['pt-br', 'pt-pt'],
  nl: ['nl-nl'],
  pl: ['pl-pl'],
  cs: ['cs-cz'],
  hu: ['hu-hu'],
  ru: ['ru-ru'],
  uk: ['uk-ua'],
  el: ['el-gr'],
  fi: ['fi-fi'],
  tr: ['tr-tr'],
  bg: ['bg-bg'],
  ro: ['ro-ro'],
  sk: ['sk-sk'],
  hr: ['hr-hr'],
  id: ['id-id'],
  ca: ['ca-es', 'ca-valencia'],
  sv: ['sv-se'],
  no: ['nb-no'],
  mk: ['mk-mk'],
  sr: ['sr-rs'],
} as const;
const scripts = {
  armenian: ['armenian-eastern'],
  bengali: ['bengali-standard'],
  cyrillic: [
    'cyrillic-russian',
    'cyrillic-bashkir',
    'cyrillic-belarusian',
    'cyrillic-bulgarian',
    'cyrillic-kazakh',
    'cyrillic-kyrgyz',
    'cyrillic-macedonian',
    'cyrillic-mongolian',
    'cyrillic-serbian',
    'cyrillic-tajik',
    'cyrillic-ukrainian',
    'cyrillic-uzbek',
  ],
  devanagari: ['devanagari-hindi'],
  georgian: ['georgian-mkhedruli'],
  greek: ['greek-modern'],
  gujarati: ['gujarati-standard'],
  gurmukhi: ['gurmukhi-standard'],
  hangul: ['hangul-korean'],
  kana: [
    'kana-hiragana',
    'kana-katakana',
  ],
  kannada: ['kannada-standard'],
  khmer: ['khmer-standard'],
  lao: ['lao-standard'],
  latin: [
    'latin-german',
    'latin-croatian',
    'latin-czech',
    'latin-dutch',
    'latin-finnish',
    'latin-french',
    'latin-hungarian',
    'latin-indonesian',
    'latin-italian',
    'latin-polish',
    'latin-portuguese',
    'latin-romanian',
    'latin-slovak',
    'latin-spanish',
    'latin-swedish',
    'latin-turkish',
  ],
  malayalam: ['malayalam-standard'],
  sinhala: ['sinhala-standard'],
  telugu: ['telugu-standard'],
  thai: ['thai-standard'],
} as const;

export type Language = keyof typeof languages;
export type Script = keyof typeof scripts;
export type Dialect = (typeof languages)[keyof typeof languages][number];
export type ScriptVariant = (typeof scripts)[keyof typeof scripts][number];

/** What can be added in the popup, each with its variants; the first one is the default. */
export const LANGUAGES: Record<string, readonly Dialect[]> = languages;
export const SCRIPTS: Record<string, readonly ScriptVariant[]> = scripts;

/** A language or script in the user's list. */
export interface Choice<Variant extends string = string> {
  id: string;
  on: boolean;
  variant: Variant;
}

export type LanguageChoice = Choice<Dialect>;

/** Shifts the page's own text colour towards a hue, so that scripts can be told apart. */
export interface Tint {
  /** From 0 to 359, as in OKLCH. */
  hue: number;
  /** In percent; 0 leaves the colour alone. */
  strength: number;
}

export interface ScriptChoice extends Choice<ScriptVariant> {
  tint?: Tint;
  /** How much rare letters are favoured, from 0 to 1; see `config.ts`. */
  rare?: number;
}

/**
 * Lowest phonetic match, in percent, at which a word is respelled, by "dialect/variant".
 * It belongs to the pair, because the same value means something else for each: German
 * suits kana far better than English does. Only values that were changed are listed.
 */
export type Matches = Record<string, number>;

const pair = (dialect: Dialect, variant: ScriptVariant): string => `${dialect}/${variant}`;
const DEFAULTS: Partial<Record<ScriptVariant, Partial<Record<Dialect, number>>>> = defaultMatches;
export const languageOf = (dialect: Dialect): Language => Object.keys(languages).find((id) => LANGUAGES[id]!.includes(dialect)) as Language;
export const defaultMatchOf = (dialect: Dialect, variant: ScriptVariant): number =>
  DEFAULTS[variant]?.[dialect] ?? DEFAULT_MATCH;
export const matchOf = (matches: Matches, dialect: Dialect, variant: ScriptVariant): number =>
  matches[pair(dialect, variant)] ?? defaultMatchOf(dialect, variant);
/** A slider that is set back to its start follows it from then on, also where a later version starts elsewhere. */
export function withMatch(matches: Matches, dialect: Dialect, variant: ScriptVariant, value: number): Matches {
  const { [pair(dialect, variant)]: _, ...others } = matches;
  return value === defaultMatchOf(dialect, variant) ? others : { ...others, [pair(dialect, variant)]: value };
}

/** The script each language is written in, by its id among the scripts. */
const WRITTEN_IN: Readonly<Record<Language, string>> = {
  en: 'latin',
  de: 'latin',
  it: 'latin',
  es: 'latin',
  fr: 'latin',
  pt: 'latin',
  nl: 'latin',
  pl: 'latin',
  cs: 'latin',
  hu: 'latin',
  ru: 'cyrillic',
  uk: 'cyrillic',
  el: 'greek',
  fi: 'latin',
  tr: 'latin',
  bg: 'cyrillic',
  ro: 'latin',
  sk: 'latin',
  hr: 'latin',
  id: 'latin',
  ca: 'latin',
  sv: 'latin',
  no: 'latin',
  mk: 'cyrillic',
  sr: 'cyrillic',
};

/**
 * Whether a language is respelled in a script, by "language/script" and whatever the variants. Someone
 * may want one language in fewer scripts than another. Only pairs that were changed are listed.
 */
export type Pairs = Record<string, boolean>;

/** The language that a variant spells like, where each language has a spelling of its own. */
const SPELLS_LIKE: Partial<Record<ScriptVariant, Language>> = {
  'latin-croatian': 'hr',
  'latin-czech': 'cs',
  'latin-dutch': 'nl',
  'latin-finnish': 'fi',
  'latin-french': 'fr',
  'latin-german': 'de',
  'latin-hungarian': 'hu',
  'latin-indonesian': 'id',
  'latin-italian': 'it',
  'latin-polish': 'pl',
  'latin-portuguese': 'pt',
  'latin-romanian': 'ro',
  'latin-slovak': 'sk',
  'latin-spanish': 'es',
  'latin-swedish': 'sv',
  'latin-turkish': 'tr',
};

type Written = Pick<ScriptChoice, 'id' | 'variant'>;

/** Whether the words of a language stand in the letters of a script already. */
export const sharesLetters = (language: string, { id }: Pick<Written, 'id'>): boolean => WRITTEN_IN[language as Language] === id;
/**
 * Respelling a language in its own script would mostly give the same words, but may be wanted for another variant.
 * In Latin letters it is what they are for, as "large" becomes "lardž": only the language itself is left out there.
 */
export const startsPaired = (language: string, script: Written): boolean => {
  const like = SPELLS_LIKE[script.variant];
  return like ? like !== language : !sharesLetters(language, script);
};
export const isPaired = (pairs: Pairs, language: string, script: Written): boolean =>
  pairs[`${language}/${script.id}`] ?? startsPaired(language, script);
export const withPair = (pairs: Pairs, language: string, script: string, on: boolean): Pairs =>
  ({ ...pairs, [`${language}/${script}`]: on });

/** Scripts that are easily mistaken for each other. */
export interface Lookalikes {
  scripts: readonly [string, string];
  /** "close" for nearly the same letters, "some" if only part of them look alike. */
  degree: 'some' | 'close';
}

export const LOOKALIKES: readonly Lookalikes[] = [
  { scripts: ['cyrillic', 'greek'], degree: 'some' },
  { scripts: ['kannada', 'telugu'], degree: 'close' },
  { scripts: ['bengali', 'devanagari'], degree: 'some' },
  { scripts: ['devanagari', 'gujarati'], degree: 'some' },
  { scripts: ['devanagari', 'gurmukhi'], degree: 'some' },
  { scripts: ['lao', 'thai'], degree: 'some' },
  { scripts: ['cyrillic', 'latin'], degree: 'some' },
  { scripts: ['greek', 'latin'], degree: 'some' },
];

/** The entry in a list that a script is most easily mistaken for. */
export function lookalikeOf(
  id: string, present: readonly string[], all: readonly Lookalikes[] = LOOKALIKES,
): { id: string; degree: Lookalikes['degree'] } | null {
  const found = all.flatMap(({ scripts: [a, b], degree }) => {
    const other = a === id ? b : b === id ? a : null;
    return other && present.includes(other) ? [{ id: other, degree }] : [];
  });
  return found.find(({ degree }) => degree === 'close') ?? found[0] ?? null;
}

/** Regions that speak closer to another dialect than to the first one of the list. */
const REGIONS: Partial<Record<Dialect, RegExp>> = {
  'en-au': /^en-AU\b/i,
  'en-nz': /^en-NZ\b/i,
  'en-gb': /^en-(GB|IE|IN|ZA)\b/i,
  'es-419': /^es-(?!ES\b)/i,
  'pt-pt': /^pt-(?!BR\b)/i,
  // Firefox is available in Valencian as a language of its own.
  'ca-valencia': /^ca-(?:ES-)?valencia\b/i,
};

/** Follows the language of the system, as far as it says something about the new entry. */
export function newLanguage(id: string, systemLanguage: string): LanguageChoice {
  const variant = LANGUAGES[id]!.find((dialect) => REGIONS[dialect]?.test(systemLanguage)) ?? LANGUAGES[id]![0]!;
  return { id, on: true, variant };
}

/** Starts with the spelling that a reader of the system's language knows, if there is one. */
export function newScript(id: string, systemLanguage = ''): ScriptChoice {
  const language = languageIn(systemLanguage);
  return { id, on: true, variant: SCRIPTS[id]!.find((variant) => SPELLS_LIKE[variant] === language) ?? SCRIPTS[id]![0]! };
}

/** "en" for "en-GB". Norwegian is declared as either "no" or "nb", by pages and by browsers. */
export const languageIn = (tag: string): string => tag.toLowerCase().split(/[-_]/)[0]!.replace(/^nb$/, 'no');

/** The list before anyone changed it: the system's language if it is on offer, and English, which much of the web is in. */
export function defaultLanguages(systemLanguage: string): LanguageChoice[] {
  const id = languageIn(systemLanguage);
  return [...new Set([Object.hasOwn(LANGUAGES, id) ? id : 'en', 'en'])].map((one) => newLanguage(one, systemLanguage));
}

/**
 * Leaves out what this version does not offer, such as entries synced from a later one.
 * Only for reading: storing the result would delete them on all devices.
 */
export const known = <T extends Choice>(choices: readonly T[], catalog: Record<string, readonly string[]>): T[] =>
  choices.filter(({ id, variant }) => Object.hasOwn(catalog, id) && (catalog[id]!.length === 0 || catalog[id]!.includes(variant)));
