// What every script and language on offer needs. A new one is covered as soon as it is in the catalog.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSample } from '../../src/engine/coverage.ts';
import { parseLevels } from '../../src/engine/levels.ts';
import { BONUSES, PACKS } from '../../src/engine/packs/index.ts';
import { isSound } from '../../src/engine/phonetics.ts';
import { EXAMPLE_WORDS } from '../../src/lang/examples.ts';
import { defaultMatchOf, LANGUAGES, LOOKALIKES, SCRIPTS } from '../../src/shared/catalog.ts';
import { ENOUGH_WORDS, HIGHEST_MATCH } from '../../src/shared/config.ts';
import defaultMatches from '../../src/shared/default-matches.json' with { type: 'json' };
import { letterValues, type Values } from '../../scripts/letter-values.ts';
import { rarityInputs } from '../../scripts/rarity-inputs.ts';

const dialects = Object.values(LANGUAGES).flat();
const variants = Object.values(SCRIPTS).flat();
const messages = (locale: string): Record<string, { message: string }> =>
  JSON.parse(readFileSync(`public/_locales/${locale}/messages.json`, 'utf8'));
const key = (kind: string, id: string): string => `${kind}_${id.replaceAll('-', '_')}`;

describe.each(variants)('%s', (variant) => {
  it('only uses known sounds', () => {
    expect(PACKS[variant].graphemes.flatMap(({ sounds }) => sounds.split(' ')).filter((sound) => !isSound(sound))).toEqual([]);
  });

  it.each(dialects)('starts with a match that is of use, within the slider, for %s', (dialect) => {
    expect(defaultMatchOf(dialect, variant)).toBeGreaterThanOrEqual(ENOUGH_WORDS[0]![0]);
    expect(defaultMatchOf(dialect, variant)).toBeLessThanOrEqual(HIGHEST_MATCH);
  });
});

// If one of these fails, `npm run build:rarity` is due.
it('every pair of script and dialect has a start that was worked out', () => {
  expect(Object.fromEntries(Object.entries(defaultMatches).map(([variant, all]) => [variant, Object.keys(all)])))
    .toEqual(Object.fromEntries(variants.map((variant) => [variant, [...dialects]])));
});

it.each(variants)('the letters of %s are rated by the current sounds and words', async (variant) => {
  const current = await Promise.all(dialects.map(async (dialect) => [dialect, await rarityInputs(variant, dialect)] as const));
  expect(JSON.parse(readFileSync(`src/engine/packs/rarity/${variant}.json`, 'utf8')).inputs).toEqual(Object.fromEntries(current));
});

const levelsFor = (variant: string) => parseLevels(readFileSync(`public/sample/levels/${variant}.tsv`, 'utf8'));
it.each(variants)('%s has a level for every word of the samples', (variant) => {
  const words = (dialect: string): number => parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8')).ipa.length;
  expect([...levelsFor(variant)].map(([dialect, levels]) => [dialect, levels.length])).toEqual(dialects.map((dialect) => [dialect, words(dialect)]));
});

// All of them would take minutes.
it('the stored letter values are what the script works out', async () => {
  const pairs = [{ dialect: 'de-de', variant: 'cyrillic-russian' }, { dialect: 'en-us', variant: 'greek-modern' }] as const;
  const current = await letterValues(pairs);
  const named = (values: Values[]) => Object.fromEntries(pairs.map(({ dialect, variant }, i) => [`${dialect}/${variant}`, values[i]]));
  expect(named(pairs.map(({ dialect, variant }) => ({ match: defaultMatchOf(dialect, variant), levels: levelsFor(variant).get(dialect)!, bonuses: BONUSES[variant][dialect] })))).toEqual(named(current));
}, 180_000);

it.each(dialects)('%s has a dictionary', (dialect) => expect(existsSync(`public/dict/${dialect}.tsv`)).toBe(true));

it('every language has example words', () => expect(Object.keys(EXAMPLE_WORDS)).toEqual(Object.keys(LANGUAGES)));

it('scripts that look alike are in the catalog', () => {
  expect(LOOKALIKES.flatMap(({ scripts }) => scripts).filter((id) => !Object.hasOwn(SCRIPTS, id))).toEqual([]);
});

it.each(readdirSync('public/_locales'))('the texts in "%s" name their language', (locale) => expect(messages(locale).locale!.message).toBe(locale.replace('_', '-')));

it.each(readdirSync('public/_locales'))('the texts in "%s" are complete', (locale) => {
  const names = [
    ...Object.keys(LANGUAGES).map((id) => key('language', id)),
    ...Object.keys(SCRIPTS).map((id) => key('script', id)),
    ...[...dialects, ...variants].map((id) => key('variant', id)),
  ];
  expect(Object.keys(messages(locale))).toEqual(expect.arrayContaining([...names, ...Object.keys(messages('en'))]));
});

it.each(readdirSync('public/_locales'))('the texts in "%s" fill in the same values and suit the stores', (locale) => {
  const values = (texts: Record<string, { message: string }>) =>
    Object.fromEntries(Object.entries(texts).map(([id, { message }]) => [id, (message.match(/\$\d/g) ?? []).sort()]));
  expect(values(messages(locale))).toEqual(values(messages('en')));
  // Chrome refuses a longer one.
  expect(messages(locale).extDescription!.message.length).toBeLessThanOrEqual(132);
});

it('the form for wrong respellings offers every script and dialect', () => {
  const form = readFileSync('.github/ISSUE_TEMPLATE/2-transcription.yml', 'utf8');
  const texts = messages('en');
  const name = (kind: string, id: string): string => texts[key(kind, id)]!.message;
  const expected = [
    ...Object.entries(LANGUAGES).flatMap(([id, all]) => all.map((dialect) => `${name('language', id)} (${name('variant', dialect)})`)),
    ...Object.entries(SCRIPTS).flatMap(([id, all]) => all.map((variant) => `${name('script', id)} (${name('variant', variant)})`)),
  ];
  const offered = [...form.matchAll(/^ +- (?!type:)(.+)$/gm)].map(([, option]) => option);
  expect(offered).toEqual(expect.arrayContaining(expected));
});
