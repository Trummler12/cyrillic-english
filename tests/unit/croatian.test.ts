import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell, faulty, detect } = speakerOf('hr-hr');

it('every entry works', () => expect(faulty()).toEqual([]));

it.each([
  // Every letter has one sound, and so do "lj", "nj" and "dž".
  ['kuća mačka ljubav konj', 'kˈutɕa mˈatʃka ʎˈubav kˈoɲ'],
  // An r can be the only sound that carries a syllable.
  ['crn grad', 'tsrn ɡrˈad'],
  // The stress is never on the last syllable. Where it is in longer words, the spelling does not tell.
  ['dobar čovjek', 'dˈobar tʃˈovjek'],
])('%s', (words, expected) => expect(say(words)).toBe(expected));

it('is the other alphabet of the same language in Serbian Cyrillic', () => {
  expect(spell('cyrillic-serbian', 'djeca čovjek lijep')).toBe('дјеца човјек лијеп');
  expect(spell('cyrillic-serbian', 'hvala ljubav đak čaj zagreb')).toBe('хвала љубав ђак чај загреб');
});

it('has an е in Russian after hard and soft consonants', () => expect(spell('cyrillic-russian', 'mjesto ulice')).toBe('мьесто улице'));

it('knows places and people', () => expect(spell('cyrillic-serbian', 'krk dalmacija tuđman')).toBe('крк далмација туђман'));

it('is told from other languages', () => {
  expect(detect('Mačka spava na kauču i ne želi izaći iz kuće.')).toEqual(['hr']);
  expect(detect('Ovo je vrlo dobra knjiga, ali nemam vremena.')).toEqual(['hr']);
  expect(detect('Kočka spí na pohovce, protože nechce jít ven.')).toEqual(['cs']);
});
