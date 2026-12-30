import { expect, it } from 'vitest';
import { defaultLanguages } from '../../src/shared/catalog.ts';
import { examplePage } from '../../src/shared/example-pages.ts';

it.each([
  ['de-CH', 'https://de.wikipedia.org/wiki/Baum'],
  ['nl', 'https://nl.wikipedia.org/wiki/Boom_(plant)'],
  ['nb-NO', 'https://no.wikipedia.org/wiki/Tre'],
  ['es', 'https://es.wikipedia.org/wiki/%C3%81rbol'],
  // Not supported, so the introduction is about English.
  ['ja', 'https://en.wikipedia.org/wiki/Tree'],
])('leads from a browser in %s to %s', (system, url) => expect(examplePage(defaultLanguages(system)[0]!.id)).toBe(url));
