// Names, and the ending that most adjectives and many surnames have.
import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell } = speakerOf('ru-ru');

it('knows countries that Wiktionary also lists as common nouns', () => {
  expect(say('россия украина америка')).toBe('rasʲˈija ukraˈina amʲˈerʲika');
});

it('leaves out the last sound of "-ий" and "-ый"', () => {
  expect(spell('georgian-mkhedruli', 'русский новый')).toBe('რუსკი ნოვი');
  expect(spell('cyrillic-serbian', 'который')).toBe('катори');
  // But not after another vowel.
  expect(say('мой')).toBe('mˈoj');
});
