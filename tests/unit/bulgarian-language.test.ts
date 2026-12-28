import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell, faulty, detect } = speakerOf('bg-bg');

it('every entry works', () => expect(faulty()).toEqual([]));

it.each([
  // Vowels keep their sound without the stress, as in the names of cities.
  ['човек добре благодаря', 'tʃovˈek dobrˈe blaɡodarʲˈa'],
  ['къща българия', 'kˈɤʃta bɤlɡarˈija'],
  // Consonants are voiceless at the end, and soft before "я" and "ю".
  ['град хляб мляко', 'ɡrˈat xlʲˈap mlʲˈako'],
  // Two sounds in one letter.
  ['нощ', 'nˈoʃt'],
])('%s', (words, expected) => expect(say(words)).toBe(expected));

it('has letters for its sounds in other scripts', () => {
  expect(spell('kana-katakana', 'добре')).toBe('ドブレ');
  expect(spell('georgian-mkhedruli', 'град')).toBe('გრატ');
});

it('is told from Russian and Ukrainian', () => {
  expect(detect('Котката спи на дивана и не иска да излиза, защото навън е студено.')).toEqual(['bg']);
  expect(detect('Това е много добра книга, но нямам време.')).toEqual(['bg']);
  expect(detect('Это очень хорошая книга, но у меня нет времени.')).toEqual(['ru']);
});
