import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell, faulty, detect } = speakerOf('hu-hu');

it('every entry works', () => expect(faulty()).toEqual([]));

it.each([
  // "s" and "sz" are the other way round than in Polish.
  ['szép város', 'sˈeːp vˈaːroʃ'],
  ['könyv magyar nyelv lyuk', 'kˈøɲv mˈɑɟɑr ɲˈɛlv jˈuk'],
  // A long "sz" repeats only the s.
  ['hosszú asszony', 'hˈosːuː ˈɑsːoɲ'],
  // A j melts with the consonant before it.
  ['tudja látja menjünk', 'tˈuɟːɑ lˈaːcːɑ mˈɛɲːyŋk'],
  ['egyszer', 'ˈɛcsɛr'],
])('%s', (words, expected) => expect(say(words)).toBe(expected));

it('uses the letters that scripts have for its vowels', () => {
  expect(spell('cyrillic-kazakh', 'könyv')).toContain('ө');
});

it('is told from other languages', () => {
  expect(detect('A macska a kanapén alszik, és nem akar kimenni a házból.')).toEqual(['hu']);
  expect(detect('Ez egy nagyon jó könyv, de nincs időm.')).toEqual(['hu']);
  expect(detect('Kot śpi na kanapie i nie chce wyjść z domu.')).not.toContain('hu');
});
