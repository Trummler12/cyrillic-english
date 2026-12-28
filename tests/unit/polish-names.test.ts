// Names that every text about the country has, but the word list hardly ever.
import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell } = speakerOf('pl-pl');

it('cities and people', () => {
  expect(spell('kana-katakana', 'wrocław chopin')).toBe('ヴロツワフ ショペン');
  expect(spell('cyrillic-russian', 'sopot')).toBe('сопот');
});

it('the r and z of "marznąć" are two sounds', () => expect(say('zmarznięty')).toBe('zmarzɲˈɛntɨ'));
