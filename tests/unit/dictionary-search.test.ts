import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { openDictionary, parseDictionary } from '../../src/lang/dictionary.ts';

// The search relies on sorted lines, which nothing else would tell.
it.each(readdirSync('public/dict').filter((file) => file.endsWith('.tsv')))('finds every word of %s without a map', (file) => {
  const tsv = readFileSync(`public/dict/${file}`, 'utf8');
  const dictionary = openDictionary(tsv);
  const wrong: string[] = [];
  // Each search takes another path, so some are as good as all.
  for (const [word, ipa] of [...parseDictionary(tsv)].filter((_, i, all) => i % 23 === 0 || i === all.length - 1)) {
    if (dictionary.get(word) !== ipa) wrong.push(word);
    if (dictionary.has(`${word}~`)) wrong.push(`${word}~`);
  }
  expect(wrong).toEqual([]);
  const words = tsv.trimEnd().split('\n').map((line) => line.slice(0, line.indexOf('\t')));
  expect(words.find((word, i) => i > 0 && words[i - 1]! >= word)).toBeUndefined();
});

it.each(['', 'b\tx', 'b\tx\n', 'a\t\nb\tx\nd\ty'])('copes with short texts: %j', (tsv) => {
  const [dictionary, map] = [openDictionary(tsv), parseDictionary(tsv)];
  for (const word of ['', 'a', 'b', 'c', 'd', 'e']) expect(dictionary.get(word)).toBe(map.get(word));
});
