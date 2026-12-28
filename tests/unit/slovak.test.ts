import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell, faulty, detect } = speakerOf('sk-sk');

it('every entry works', () => expect(faulty()).toEqual([]));

it.each([
  // An e or i softens d, t and n, but not in all words.
  ['deti teraz ticho', 'ɟˈeci tˈeras cˈixo'],
  // "Ô" and "ia" have a glide in front of the vowel.
  ['stôl biely', 'stwˈol bjˈeli'],
  ['dobrý ďakujem mačka', 'dˈobriː ɟˈakujem mˈatʃka'],
])('%s', (words, expected) => expect(say(words)).toBe(expected));

it('has letters for its sounds in other scripts', () => {
  expect(spell('cyrillic-serbian', 'ďakujem')).toBe('ђакујем');
  expect(spell('kana-katakana', 'káva')).toBe('カーヴァ');
});

it('is told from Czech', () => {
  expect(detect('Mačka spí na gauči, pretože nechce ísť von.')).toEqual(['sk']);
  expect(detect('Toto je veľmi dobrá kniha, ale nemám čas.')).toEqual(['sk']);
  expect(detect('Kočka spí na pohovce, protože nechce jít ven.')).toEqual(['cs']);
});
