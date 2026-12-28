import { expect, it } from 'vitest';
import { judgeSentence } from '../../src/lang/detect.ts';

it.each([
  ['В 1930-е годы началась интенсивная индустриализация города, сопровождавшаяся быстрым ростом населения.', 'bg', 'ru'],
  ['A 2004-es és a 2008-as választás után is ő volt a polgármester.', 'es', 'hu'],
])('does not take the ending of a number for a word: %s', (sentence, other, own) => {
  expect(judgeSentence(sentence, other)).not.toBe('yes');
  expect(judgeSentence(sentence, own)).not.toBe('no');
});
