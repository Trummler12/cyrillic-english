import { type Dialect, isPaired, known, type Language, LANGUAGES, matchOf, SCRIPTS, type ScriptVariant } from '../shared/catalog.ts';
import { DEFAULT_RARE } from '../shared/config.ts';
import type { Settings } from '../shared/settings.ts';
import type { createLetterStore } from './letters.ts';
import { createRareTransliterator } from './rarity.ts';
import { type Spelling, spellInFirst } from './transliterate.ts';

const ORDER = Object.keys(LANGUAGES);

export interface Wanted {
  dialects: ReadonlyMap<Language, Dialect>;
  scripts: {
    id: string;
    variant: ScriptVariant;
    rare: number;
    /** One for each dialect; null where the language is not respelled in this script. */
    minMatches: (number | null)[];
  }[];
}

/** What the settings ask for, without anything that is switched off or unknown to this version. */
export function wantedOf({ languages, scripts, matches, pairs }: Pick<Settings, 'languages' | 'scripts' | 'matches' | 'pairs'>): Wanted {
  // The order in the popup is a matter of taste, and must not decide what language a sentence is taken for.
  const inOrder = known(languages, LANGUAGES).filter(({ on }) => on).sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  const dialects = new Map(inOrder.map(({ id, variant }) => [id as Language, variant]));
  return {
    dialects,
    scripts: known(scripts, SCRIPTS).filter(({ on }) => on).map(({ id, variant, rare = DEFAULT_RARE }) => ({
      id, variant, rare, minMatches: [...dialects].map(([language, dialect]) => (isPaired(pairs, language, { id, variant }) ? matchOf(matches, dialect, variant) : null)),
    })),
  };
}

/** Loads the scripts and gives the spelling of a word in the first one that suits it. */
export async function loadSpelling({ dialects, scripts }: Wanted, lettersOf: ReturnType<typeof createLetterStore>): Promise<(language: Language, ipa: string) => Spelling | null> {
  const spellIn = new Map(await Promise.all([...dialects].map(async ([language, dialect], i) => [language, spellInFirst(
    (await Promise.all(scripts.map(async ({ id, variant, rare, minMatches }) => {
      const minMatch = minMatches[i];
      if (minMatch == null) return [];
      const { speller, bonuses } = await lettersOf(variant, dialect);
      return [{ id, lang: speller.lang, minMatch, transliterate: createRareTransliterator(speller, { bonuses, strength: rare, minMatch }) }];
    }))).flat(),
  )] as const)));
  return (language, ipa) => spellIn.get(language)!(ipa);
}
