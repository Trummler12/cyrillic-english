// Names and the forms that are put together from a name and an ending.
import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell } = speakerOf('fi-fi');

it('joins endings as endings, not as abbreviations', () => {
  expect(say('pariisissa')).toBe('pˈɑriːsisːˌɑ');
  expect(say('kaliforniasta')).toBe('kˈɑliforniɑstˌɑ');
});

it('knows cities', () => expect(say('turku turussa tampere jyväskylä')).toBe('tˈurku tˈurusːɑ tˈɑmpere jˈyvæskylæ'));

it('writes "ng" once', () => {
  expect(spell('cyrillic-russian', 'rengas')).toBe('ренгас');
  expect(spell('kana-katakana', 'helsingin')).toBe('ヘルスィンギン');
});
