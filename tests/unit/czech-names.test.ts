// Words and names that Wiktionary lacks, but whose letters show that they are Czech.
import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell } = speakerOf('cs-cz');

it('a word with a letter that only Czech has follows the rules', () => {
  expect(say('nejspíš popravdě seržant každej')).toBe('nˈɛjspiːʃ pˈopravɟɛ sˈɛrʒant kˈaʒdɛj');
});

it('names that every text about the country has', () => {
  expect(spell('cyrillic-russian', 'brno ostrava dvořák')).toBe('брно острава дворжак');
  expect(spell('kana-katakana', 'čapek janáček')).toBe('チャペック ヤナーチェック');
});

it('"v" is a в, which readers make voiceless themselves', () => {
  expect(spell('cyrillic-russian', 'v autě')).toBe('в аутье');
});
