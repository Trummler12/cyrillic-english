export type Dialect = 'en-us' | 'en-gb';
export type ScriptVariant = 'cyrillic-russian';

/** What can be added in the popup, each with its variants; the first one is the default. */
export const LANGUAGES: Record<string, readonly Dialect[]> = { en: ['en-us', 'en-gb'] };
export const SCRIPTS: Record<string, readonly ScriptVariant[]> = { cyrillic: ['cyrillic-russian'] };

/** A language or script in the user's list. */
export interface Choice<Variant extends string = string> {
  id: string;
  on: boolean;
  variant: Variant;
}

export type LanguageChoice = Choice<Dialect>;

export interface ScriptChoice extends Choice<ScriptVariant> {
  /**
   * Lowest phonetic match, in percent, at which a word is respelled. Each script has
   * its own, because scripts differ a lot in how well they can express a language.
   */
  minMatch: number;
}

const DEFAULT_MIN_MATCH = 85;

/** Regions whose English is closer to the British than to the American dictionary. */
const BRITISH = /^en-(AU|GB|IE|IN|NZ|ZA)\b/i;

/** Follows the language of the system, as far as it says something about the new entry. */
export function newLanguage(id: string, systemLanguage: string): LanguageChoice {
  const variant = id === 'en' && BRITISH.test(systemLanguage) ? 'en-gb' : LANGUAGES[id]![0]!;
  return { id, on: true, variant };
}

export const newScript = (id: string): ScriptChoice => ({
  id, on: true, variant: SCRIPTS[id]![0]!, minMatch: DEFAULT_MIN_MATCH,
});

/** The list before anyone changed it: the system's language if it is on offer, otherwise English. */
export function defaultLanguages(systemLanguage: string): LanguageChoice[] {
  const id = systemLanguage.split('-')[0]!.toLowerCase();
  return [newLanguage(Object.hasOwn(LANGUAGES, id) ? id : 'en', systemLanguage)];
}

/**
 * Leaves out what this version does not offer, such as entries synced from a later one.
 * Only for reading: storing the result would delete them on all devices.
 */
export const known = <T extends Choice>(choices: readonly T[], catalog: Record<string, readonly string[]>): T[] =>
  choices.filter(({ id, variant }) => Object.hasOwn(catalog, id) && (catalog[id]!.length === 0 || catalog[id]!.includes(variant)));
