import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { judgeSentence } from '../../src/lang/detect.ts';
import { type Dialect, languageOf, LANGUAGES } from '../../src/shared/catalog.ts';

// A function word of one language is often a common word of another, such as "ja" or "mai". A button or heading with
// nothing else would then never be respelled, whatever the page says about its language.
it.each(Object.values(LANGUAGES).flat() as Dialect[])('hardly any common word of %s is taken for another language by itself', (dialect) => {
  const words = readFileSync(`public/sample/${dialect}.tsv`, 'utf8').trim().split('\n').map((line) => line.split('\t'));
  const all = words.reduce((sum, [, , count]) => sum + Number(count), 0);
  const foreign = words.filter(([word]) => judgeSentence(word!, languageOf(dialect)) === 'no');
  // Articles are full of foreign names, whose "de", "la" and "the" are in the samples as well.
  expect(foreign.reduce((sum, [, , count]) => sum + Number(count), 0) / all, foreign.map(([word]) => word).join(' ')).toBeLessThan(0.01);
});
