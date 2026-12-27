import { expect, test } from 'vitest';
import { defaultLanguages, known, LANGUAGES, lookalikeOf, matchOf, newScript, SCRIPTS, withMatch } from '../../src/shared/catalog.ts';

test.each([
  ['en-US', 'en-us'], ['en', 'en-us'], ['en-CA', 'en-us'], ['en-GB', 'en-gb'], ['en-AU', 'en-gb'],
  // Not on offer yet, or never.
  ['fr-CH', 'en-us'], ['constructor', 'en-us'],
])('a system in %s starts with %s', (system, variant) => {
  expect(defaultLanguages(system)).toEqual([{ id: 'en', on: true, variant }]);
});

test('a system in another language on offer starts with that and English', () => {
  expect(defaultLanguages('de-CH')).toEqual([{ id: 'de', on: true, variant: 'de-de' }, { id: 'en', on: true, variant: 'en-us' }]);
});

test('entries from a later version are dropped', () => {
  const cyrillic = newScript('cyrillic');
  expect(known([cyrillic, { ...cyrillic, id: 'kana' }, { ...cyrillic, id: 'toString' }], SCRIPTS)).toEqual([cyrillic]);
  expect(known([{ id: 'en', on: true, variant: 'en-xx' }], LANGUAGES)).toEqual([]);
});

test('a minimum match belongs to one dialect and one variant', () => {
  const matches = withMatch({}, 'en-gb', 'cyrillic-russian', 72);
  expect(matchOf(matches, 'en-gb', 'cyrillic-russian')).toBe(72);
  expect(matchOf(matches, 'en-us', 'cyrillic-russian')).toBe(85);
});

test('a warning names the script that is mistaken most easily', () => {
  const all = [{ scripts: ['a', 'b'], degree: 'some' }, { scripts: ['c', 'a'], degree: 'close' }] as const;
  expect(lookalikeOf('a', ['b', 'c'], all)).toEqual({ id: 'c', degree: 'close' });
  expect(lookalikeOf('b', ['a', 'c'], all)).toEqual({ id: 'a', degree: 'some' });
  expect(lookalikeOf('b', ['c'], all)).toBeNull();
});
