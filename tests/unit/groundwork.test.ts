// What more sounds and languages must not change for English and German.
import { expect, it } from 'vitest';
import { bonusesFor } from '../../src/engine/rarity.ts';
import { packFor } from '../../src/engine/packs/index.ts';
import { judgeBlock } from '../../src/lang/detect.ts';

it.each([
  ['en', ['Her story', 'Health care', 'Hi Sam', 'Vitamin K', 'Arsenal v Chelsea', 'Pro version', 'Bio']],
  ['de', ['Ab sofort', 'Ab 18 Jahren', 'Preis pro Stück', 'Bis Ende Mai', 'Vitamin K', 'Bio-Eier', 'Oma']],
] as const)('headings of a page in %s that share a word with another language', (language, headings) => {
  expect(headings.filter((heading) => judgeBlock([heading], [language], language)[0] !== language)).toEqual([]);
});

it('short text in another language stays out', () => {
  expect(judgeBlock(['Dans la ville', 'Nella mia casa', 'Je to pravda'], ['en', 'de'], 'en')).toEqual([null, null, null]);
});

it('letters for sounds that a language lacks have no say in what the others are worth', () => {
  const pack = packFor('cyrillic-russian', 'en-us');
  const sample = { ipa: ['ɡ ˈɛ t s', 't ˈɛ n', 'n ˈɛ t s', 'ʃ ˈɑː p'], weights: [4, 3, 2, 1] };
  const more = { ...pack, graphemes: [...pack.graphemes, { text: 'ў', sounds: 'ɯ' }] };
  expect(bonusesFor(sample, more, 80)).toEqual(bonusesFor(sample, pack, 80));
});
