// Words that Wiktionary lacks, which the spelling tells the sound of, and the "ъ" of names.
import { expect, it } from 'vitest';
import { speakerOf } from './speaker.ts';

const { say, spell } = speakerOf('bg-bg');

it('reads words without a known stress', () => {
  expect(say('страхотно контрол продукт')).toBe('straxotno kontrol produkt');
  expect(spell('kana-katakana', 'контрол')).toMatch(/^コントロ/);
});

it('has the "ъ" as in names in Russian', () => expect(spell('cyrillic-russian', 'път')).toBe('пыт'));
