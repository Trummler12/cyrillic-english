import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseSample } from '../../src/engine/coverage.ts';
import { matchesIn, parseLevels } from '../../src/engine/levels.ts';
import { defaultMatchOf, type LanguageChoice, newLanguage, newScript, type ScriptChoice, SCRIPTS } from '../../src/shared/catalog.ts';
import { placeAbove, type PlaceOptions } from '../../src/ui/place.ts';

const read = (path: string) => readFileSync(`public/sample/${path}.tsv`, 'utf8');
const LANGUAGES = ['de', 'en'].map((id) => newLanguage(id, 'de'));

/** The id of the script that a new one goes above. */
async function placeOf(id: string, present: readonly (string | ScriptChoice)[], changes: Partial<PlaceOptions> = {}): Promise<string | null> {
  const next = await placeAbove(newScript(id), {
    languages: LANGUAGES,
    scripts: present.map((one) => (typeof one === 'string' ? newScript(one) : one)),
    estimate: async (language: LanguageChoice, script: ScriptChoice) => ({
      weights: parseSample(read(language.variant)).weights,
      matches: matchesIn(parseLevels(read(`levels/${script.variant}`)).get(language.variant)!),
    }),
    minOf: (language, script) => defaultMatchOf(language.variant, script.variant),
    isPaired: () => true,
    ...changes,
  });
  return next?.id ?? null;
}

it('a script that suits few words goes above one that takes nearly all', async () => {
  expect(await placeOf('kana', ['cyrillic'])).toBe('cyrillic');
  expect(await placeOf('kana', ['greek', 'cyrillic'])).toBe('greek');
  expect(await placeOf('hangul', ['cyrillic'])).toBe('cyrillic');
});

it('most scripts go to the end, in the order they are added', async () => {
  // Which ones suit few words follows from the samples, and only few of them do.
  const above = (await Promise.all(Object.keys(SCRIPTS).filter((id) => id !== 'cyrillic').map(async (id) => [id, await placeOf(id, ['cyrillic'])] as const)))
    .flatMap(([id, next]) => (next ? [id] : []));
  expect(above).toEqual(expect.arrayContaining(['hangul', 'kana']));
  expect(above.length, above.join()).toBeLessThan(Object.keys(SCRIPTS).length / 3);
  expect(await placeOf('cyrillic', ['kana'])).toBeNull();
  expect(await placeOf('kana', [])).toBeNull();
});

it('it stays below scripts that suit few words as well', async () => {
  expect(await placeOf('hangul', ['kana', 'cyrillic'])).toBe('cyrillic');
});

it('only what is switched on counts', async () => {
  expect(await placeOf('kana', [{ ...newScript('cyrillic'), on: false }])).toBeNull();
  expect(await placeOf('kana', ['cyrillic'], { languages: LANGUAGES.map((language) => ({ ...language, on: false })) })).toBeNull();
  expect(await placeOf('kana', ['cyrillic'], { isPaired: (_language, { id }) => id !== 'cyrillic' })).toBeNull();
});

it('goes by the minimum that is set, and not by the usual one', async () => {
  // With so high a minimum, Cyrillic leaves enough words.
  expect(await placeOf('kana', ['cyrillic'], { minOf: (language, { id, variant }) => (id === 'cyrillic' ? 95 : defaultMatchOf(language.variant, variant)) })).toBeNull();
});
