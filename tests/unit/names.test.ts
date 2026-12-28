// Names as the scripts usually write them, and those that lists of words from subtitles lack.
import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

it('writes a Polish "ł" with an л before u', () => {
  const { spell } = speakerOf('pl-pl');
  expect(spell('cyrillic-russian', 'łukasz')).toBe('лукаш');
  expect(spell('cyrillic-serbian', 'łódź')).toBe('лућ');
  // A "u" after a vowel is no "ł".
  expect(spell('cyrillic-russian', 'auto')).toBe('ауто');
});

it('writes the Hungarian "gy" with ジ', () => {
  const { spell } = speakerOf('hu-hu');
  expect(spell('kana-katakana', 'magyar nagy gyula meggy')).toBe('マジャル ナジ ジュラ メッジ');
  expect(spell('kana-hiragana', 'magyar')).toBe('まじゃる');
});

it('writes the Bulgarian "ъ" as the names of cities do', () => {
  const { spell } = speakerOf('bg-bg');
  expect(spell('cyrillic-russian', 'търново')).toBe('тырново');
  expect(spell('cyrillic-ukrainian', 'търново')).toBe('тирново');
  expect(spell('cyrillic-serbian', 'търново')).toBe('тарново');
});

it.each([
  ['ro-ro', 'bucurești iași', 'bukurˈeʃti jaʃi'],
  ['hu-hu', 'pécs ózd', 'pˈeːtʃ ˈoːzd'],
  ['bg-bg', 'левски', 'lˈefski'],
] as const)('knows places in %s', (dialect, words, expected) => expect(speakerOf(dialect).say(words)).toBe(expected));
