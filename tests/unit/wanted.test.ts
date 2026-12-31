import { expect, it } from 'vitest';
import { wantedOf } from '../../src/engine/wanted.ts';
import { newLanguage, newScript } from '../../src/shared/catalog.ts';

it('does not depend on the order in which the languages are listed', () => {
  const languages = ['no', 'de', 'en'].map((id) => newLanguage(id, 'en'));
  const others = { scripts: [newScript('cyrillic', 'en')], matches: { 'de-de/cyrillic-russian': 91 }, pairs: { 'no/cyrillic': false } };
  const wanted = wantedOf({ languages, ...others });
  expect([...wanted.dialects.keys()]).toEqual(['en', 'de', 'no']);
  expect(wanted.scripts[0]!.minMatches.slice(1)).toEqual([91, null]);
  const turned = wantedOf({ languages: languages.toReversed(), ...others });
  expect([...turned.dialects]).toEqual([...wanted.dialects]);
  expect(turned.scripts).toEqual(wanted.scripts);
});
