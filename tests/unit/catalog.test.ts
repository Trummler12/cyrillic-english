import { expect, test } from 'vitest';
import { defaultLanguages, known, LANGUAGES, newScript, SCRIPTS } from '../../src/shared/catalog.ts';

test.each([
  ['en-US', 'en-us'], ['en', 'en-us'], ['en-CA', 'en-us'], ['en-GB', 'en-gb'], ['en-AU', 'en-gb'],
  // Not on offer yet, or never.
  ['de-CH', 'en-us'], ['constructor', 'en-us'],
])('a system in %s starts with %s', (system, variant) => {
  expect(defaultLanguages(system)).toEqual([{ id: 'en', on: true, variant }]);
});

test('entries from a later version are dropped', () => {
  const cyrillic = newScript('cyrillic');
  expect(known([cyrillic, { ...cyrillic, id: 'kana' }, { ...cyrillic, id: 'toString' }], SCRIPTS)).toEqual([cyrillic]);
  expect(known([{ id: 'en', on: true, variant: 'en-xx' }], LANGUAGES)).toEqual([]);
});
