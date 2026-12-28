import { expect, it } from 'vitest';
import { judgeBlock, judgeSentence } from '../../src/lang/detect.ts';
import { type Language, LANGUAGES } from '../../src/shared/catalog.ts';

it.each([
  ['В 1930-е годы началась интенсивная индустриализация города, сопровождавшаяся быстрым ростом населения.', 'bg', 'ru'],
  ['A 2004-es és a 2008-as választás után is ő volt a polgármester.', 'es', 'hu'],
])('does not take the ending of a number for a word: %s', (sentence, other, own) => {
  expect(judgeSentence(sentence, other)).not.toBe('yes');
  expect(judgeSentence(sentence, own)).not.toBe('no');
});

// From the pages of the manual verification, with all languages switched on.
it.each([
  ['fr', 'secondaire 1re à 6e)'],
  ['nl', 'Tegenwoordig behoort de huiskat tot de meest gehouden gezelschapsdieren ter wereld.'],
  ['pl', '„Szkoła” – tygodnik wydawany na przełomie XIX/XX wieku we Lwowie;'],
] as const)('leaves a sentence to the language of its page: %s', (language, sentence) => {
  expect(judgeBlock([sentence], Object.keys(LANGUAGES) as Language[], language)).toEqual([language]);
});
