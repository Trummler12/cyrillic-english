// Names, and the ending that most adjectives and many surnames have.
import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell } = speakerOf('ru-ru');

it('knows countries that Wiktionary also lists as common nouns', () => {
  expect(say('россия украина америка')).toBe('rasʲˈija ukraˈina amʲˈerʲika');
});

it('leaves out the last sound of "-ий" and "-ый"', () => {
  expect(spell('georgian-mkhedruli', 'русский новый')).toBe('რუსკი ნოვი');
  expect(spell('cyrillic-serbian', 'который')).toBe('котори');
  // But not after another vowel.
  expect(say('мой')).toBe('mˈoj');
});

it('reads a name by itself, not as the simpler spelling of another word', () => {
  // "Киёв" is a form of "кий", and "Федор" one of "Федора".
  expect(say('киев загреб петр федор')).toBe('kʲˈijif zˈaɡrʲip pʲˈotr fʲˈodar');
  // Unless the other word is far more usual than the family name.
  expect(say('черных')).toBe('tɕˈornɨx');
});
