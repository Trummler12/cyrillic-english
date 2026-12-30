import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { BONUSES, packFor } from '../../src/engine/packs/index.ts';
import { createRareTransliterator } from '../../src/engine/rarity.ts';
import { createSpeller } from '../../src/engine/transliterate.ts';
import { defaultMatchOf, type Dialect, type ScriptVariant } from '../../src/shared/catalog.ts';
import { DEFAULT_RARE } from '../../src/shared/config.ts';

/** As on a page where no setting was changed. */
const spell = (word: string, dialect: Dialect, variant: ScriptVariant): string | undefined => {
  const ipa = new RegExp(`^${word}\t([^|\n]+)`, 'm').exec(readFileSync(`public/dict/${dialect}.tsv`, 'utf8'))![1]!;
  const rarity = { bonuses: BONUSES[variant][dialect], strength: DEFAULT_RARE, minMatch: defaultMatchOf(dialect, variant) };
  return createRareTransliterator(createSpeller(packFor(variant, dialect)), rarity)(ipa.replace('^', ''))?.text;
};

// In these scripts the place in a word decides between most letters, so only a few may win for being rare.
it.each<[string, Dialect, ScriptVariant, string]>([
  ['годов', 'ru-ru', 'cyrillic-belarusian', 'гадоў'],
  ['штат', 'ru-ru', 'cyrillic-belarusian', 'штат'],
  ['część', 'pl-pl', 'cyrillic-belarusian', 'чэнсць'],
  ['million', 'en-us', 'cyrillic-belarusian', 'мільян'],
  ['county', 'en-us', 'cyrillic-tajik', 'каунти'],
  ['neue', 'de-de', 'cyrillic-tajik', 'ное'],
  ['club', 'en-us', 'cyrillic-bashkir', 'клаб'],
  ['на', 'ru-ru', 'cyrillic-uzbek', 'на'],
  ['english', 'en-us', 'cyrillic-uzbek', 'инглиш'],
  ['states', 'en-us', 'cyrillic-belarusian', 'стэйц'],
  ['states', 'en-us', 'cyrillic-bashkir', 'стейц'],
  ['million', 'en-us', 'cyrillic-uzbek', 'мильён'],
])('%s in %s and %s becomes %s', (word, dialect, variant, expected) => expect(spell(word, dialect, variant)).toBe(expected));

// Next to letters that say the same, a rare one is a mistake.
it.each<[string, Dialect, ScriptVariant, string]>([
  ['после', 'ru-ru', 'cyrillic-ukrainian', 'послє'],
  ['мая', 'ru-ru', 'cyrillic-kyrgyz', 'мая'],
  ['населения', 'ru-ru', 'cyrillic-mongolian', 'населения'],
  ['тя', 'bg-bg', 'cyrillic-russian', 'тя'],
  ['як', 'uk-ua', 'cyrillic-russian', 'як'],
  // Nor may it come up where no letter of its kind stands.
  ['historia', 'es-es', 'cyrillic-russian', 'исторья'],
  ['källa', 'sv-se', 'cyrillic-russian', 'челла'],
  ['juga', 'id-id', 'georgian-mkhedruli', 'ჯუგა'],
  ['later', 'en-us', 'cyrillic-ukrainian', 'лейтер'],
  ['järvi', 'fi-fi', 'cyrillic-ukrainian', 'ярві'],
])('%s in %s and %s stays %s', (word, dialect, variant, expected) => expect(spell(word, dialect, variant)).toBe(expected));

it('lets a Greek word get longer where that tells a sound', () => {
  expect(spell('fille', 'fr-fr', 'greek-modern')).toBe('φιγι');
});
