import { expect, test } from 'vitest';
import { defaultLanguages, defaultMatchOf, isPaired, known, LANGUAGES, lookalikeOf, matchOf, newScript, SCRIPTS, startsPaired, withMatch, withPair } from '../../src/shared/catalog.ts';

test.each([
  ['en-US', 'en-us'], ['en', 'en-us'], ['en-CA', 'en-us'], ['en-GB', 'en-gb'], ['en-AU', 'en-au'], ['en-NZ', 'en-nz'], ['en-IE', 'en-gb'],
  // Not on offer yet, or never.
  ['da-DK', 'en-us'], ['constructor', 'en-us'],
])('a system in %s starts with %s', (system, variant) => {
  expect(defaultLanguages(system)).toEqual([{ id: 'en', on: true, variant }]);
});

test('a system in another language on offer starts with that and English', () => {
  expect(defaultLanguages('de-CH')).toEqual([{ id: 'de', on: true, variant: 'de-de' }, { id: 'en', on: true, variant: 'en-us' }]);
});

test.each([['ca-ES', 'ca-es'], ['ca-AD', 'ca-es'], ['ca-valencia', 'ca-valencia'], ['ca-ES-valencia', 'ca-valencia']])('a system in %s starts with %s', (system, variant) => {
  expect(defaultLanguages(system)[0]).toEqual({ id: 'ca', on: true, variant });
});

test('entries from a later version are dropped', () => {
  const cyrillic = newScript('cyrillic');
  expect(known([cyrillic, { ...cyrillic, id: 'kana' }, { ...cyrillic, id: 'toString' }], SCRIPTS)).toEqual([cyrillic]);
  expect(known([{ id: 'en', on: true, variant: 'en-xx' }], LANGUAGES)).toEqual([]);
});

test('a minimum match belongs to one dialect and one variant', () => {
  const matches = withMatch({}, 'en-gb', 'cyrillic-russian', 72);
  expect(matchOf(matches, 'en-gb', 'cyrillic-russian')).toBe(72);
  expect(matchOf(matches, 'en-us', 'cyrillic-russian')).toBe(defaultMatchOf('en-us', 'cyrillic-russian'));
});

test('a slider set back to its start leaves nothing behind', () => {
  const start = defaultMatchOf('en-gb', 'cyrillic-russian');
  const others = withMatch({}, 'en-us', 'cyrillic-russian', 72);
  expect(withMatch(withMatch(others, 'en-gb', 'cyrillic-russian', 72), 'en-gb', 'cyrillic-russian', start)).toEqual(others);
});

test('a warning names the script that is mistaken most easily', () => {
  const all = [{ scripts: ['a', 'b'], degree: 'some' }, { scripts: ['c', 'a'], degree: 'close' }] as const;
  expect(lookalikeOf('a', ['b', 'c'], all)).toEqual({ id: 'c', degree: 'close' });
  expect(lookalikeOf('b', ['a', 'c'], all)).toEqual({ id: 'a', degree: 'some' });
  expect(lookalikeOf('b', ['c'], all)).toBeNull();
});

test('a language is respelled in every script but its own, unless someone says otherwise', () => {
  const [cyrillic, greek] = [newScript('cyrillic'), newScript('greek')];
  expect(startsPaired('ru', cyrillic)).toBe(false);
  expect(startsPaired('ru', greek)).toBe(true);
  expect(isPaired({}, 'de', cyrillic)).toBe(true);
  const pairs = withPair({}, 'de', 'cyrillic', false);
  expect(isPaired(pairs, 'de', cyrillic)).toBe(false);
  expect(isPaired(pairs, 'en', cyrillic)).toBe(true);
  expect(isPaired(pairs, 'de', greek)).toBe(true);
});

test('Latin letters are for every language but the one that is spelled like that', () => {
  const turkish = { id: 'latin', variant: 'latin-turkish' } as const;
  expect(['en', 'hr', 'tr', 'ru'].map((language) => startsPaired(language, turkish))).toEqual([true, true, false, true]);
  expect(['en', 'hr', 'tr', 'ru'].map((language) => startsPaired(language, { ...turkish, variant: 'latin-croatian' }))).toEqual([true, false, true, true]);
});

test.each([['pl', 'latin-polish'], ['pt-BR', 'latin-portuguese'], ['de-CH', 'latin-german'], ['en-US', 'latin-german'], ['nb', 'latin-german'], ['', 'latin-german']])(
  'starts Latin letters in a browser in "%s" with %s', (system, variant) => expect(newScript('latin', system)).toEqual({ id: 'latin', on: true, variant }),
);
test('starts Cyrillic letters with Russian everywhere', () => expect(newScript('cyrillic', 'uk').variant).toBe('cyrillic-russian'));
