import { expect, it } from 'vitest';
import { RULES } from '../../src/lang/rules.ts';
import { findWords } from '../../src/lang/words.ts';
import { speakerOf } from './speaker.ts';

const { say, spell, faulty, detect } = speakerOf('ru-ru');

it('every entry works', () => expect(faulty()).toEqual([]));

it.each([
  // An o without the stress is an a, and an e there an i.
  ['хорошо молоко человек', 'xaraʂˈo malakˈo tɕilavʲˈek'],
  // Not read as written.
  ['что сегодня конечно его', 'ʂtˈo sʲivˈodʲnʲa kanʲˈeʂna jivˈo'],
  ['друг год сделать', 'drˈuk ɡˈot zʲdʲˈelatʲ'],
  // Texts rarely have the dots of "ё".
  ['еще ещё насчет', 'jiɕˈo jiɕˈo naɕˈot'],
  // Forms that only the rules read.
  ['которого чувствую', 'katˈorava tɕˈustvuju'],
])('%s', (words, expected) => expect(say(words)).toBe(expected));

it('has both readings where the stress makes another word', () => expect(say('замок')).toBe('zˈamak|zamˈok'));

it('is spelled as names are', () => {
  expect(spell('georgian-mkhedruli', 'привет')).toBe('პრივეტ');
  expect(spell('kana-katakana', 'хорошо')).toBe('ホロショ');
  // Its own script is off at the beginning, but can be had.
  expect(spell('cyrillic-russian', 'щука')).toBe('щука');
});

it('is told from other languages', () => {
  expect(detect('Кошка спит на диване, потому что ей там очень тепло.')).toEqual(['ru']);
  expect(detect('Это очень хорошая книга, но у меня нет времени.')).toEqual(['ru']);
  expect(detect('The cat sleeps on the sofa.')).not.toContain('ru');
});

it('knows words with a mark for the stress, as encyclopedias write them', () => {
  expect(findWords('Ко́шка спит', RULES.ru.letters).map(({ text, key }) => [text, key])).toEqual([['Ко\u0301шка', 'кошка'], ['спит', 'спит']]);
});
