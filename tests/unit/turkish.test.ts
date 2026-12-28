import { expect, it } from 'vitest';
import { RULES } from '../../src/lang/rules.ts';
import { findWords } from '../../src/lang/words.ts';
import { speakerOf } from './speaker.ts';

const { say, spell, faulty, detect } = speakerOf('tr-tr');

it('every entry works', () => expect(faulty()).toEqual([]));

it.each([
  ['çocuk şimdi güzel', 'tʃodʒˈuk ʃimdˈi ɡyzˈel'],
  // A "ğ" makes a vowel longer, is a j between front vowels, and else silent.
  ['dağ değil ağaç', 'dˈaː dejˈil aˈatʃ'],
  // One more ending than the tables have.
  ['benimle olabilir', 'benimlˈe olabilˈiɾ'],
])('%s', (words, expected) => expect(say(words)).toBe(expected));

it('a capital "İ" is an "i" and a capital "I" is not', () => {
  expect(findWords('İÇİN ve IŞIK', RULES.tr.letters).map(({ key }) => key)).toEqual(['için', 've', 'ışık']);
  expect(say('için ışık')).toBe('itʃˈin ɯʃˈɯk');
  expect(spell('cyrillic-kazakh', 'güzel')).toBe('гүзел');
});

it('is told from other languages', () => {
  expect(detect('Kedi kanepede uyuyor ve evden çıkmak istemiyor, çünkü hava çok soğuk.')).toEqual(['tr']);
  expect(detect('Bu çok güzel bir kitap ama zamanım yok.')).toEqual(['tr']);
  expect(detect('The cat sleeps on the sofa.')).not.toContain('tr');
});

it('knows names with an ending', () => {
  expect(say("istanbul'da ankara'dan")).toBe('istˈanbulda ˈankaɾadan');
  expect(say("rock'n")).toBe('-');
});
