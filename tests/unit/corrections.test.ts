import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { alike } from '../../scripts/dict/en-american.ts';
import { correctionsOf } from '../../scripts/dict/corrections.ts';
import { withoutWritten } from '../../src/engine/phonemes.ts';
import { parseDictionary } from '../../src/lang/dictionary.ts';

const dialects = readdirSync('scripts/dict/corrections').map((file) => file.replace('.tsv', ''));
const dictionary = (dialect: string) => parseDictionary(readFileSync(`public/dict/${dialect}.tsv`, 'utf8'));

it.each(dialects)('%s has its corrections', (dialect) => {
  const dict = dictionary(dialect);
  const missing = [...correctionsOf(dialect)].filter(([word, all]) => all.join('|') !== withoutWritten(dict.get(word) ?? ''));
  expect(missing).toEqual([]);
});

it.each(['en-us', 'en-gb', 'en-au', 'de-de', 'fr-fr', 'it-it', 'es-es', 'nl-nl'])('%s says Kiribati as the country does, not as it is spelled', (dialect) => {
  expect(dictionary(dialect).get('kiribati')).toMatch(/s$/);
});

it('tells a slip from another accent', () => {
  expect(alike('l ɛ s ˈoʊ θ oʊ', 'l ə s ˈoʊ t oʊ')).toBe(false);
  expect(alike('s ɪ k l ˈoʊ n', 's ˈaɪ k l oʊ n')).toBe(false);
  expect(alike('ɹ ˈaɪ n f ˌɔː ɹ ə s t', 'ɹ ˈeɪ n f ɔː ɹ ɪ s t')).toBe(false);
  expect(alike('h ˈɛ ɹ i', 'h ˈæ ɹ i')).toBe(true);
  expect(alike('ˈɛ n dʒ ə n ˈɪ ɹ', 'ˌɛ n dʒ ɪ n ˈɪə')).toBe(true);
  expect(alike('l ˈɑː t', 'l ˈɒ t')).toBe(true);
});
