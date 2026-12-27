import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSample } from '../../src/engine/coverage.ts';
import { packFor } from '../../src/engine/packs/index.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';

/** ɘ is only in the German dictionary, where it is the weak e. */
const spell = (variant: 'cyrillic-serbian' | 'cyrillic-macedonian', ipa: string) =>
  createTransliterator(packFor(variant, ipa.includes('ɘ') ? 'de-de' : 'en-us'))(ipa)!.text;

describe('Serbian and Macedonian', () => {
  it.each([
    ['ј with a vowel letter', 'j ˈɛ s', 'јес', 'јес'],
    ['ј after a consonant, without ь', 'm j ˈuː z ɪ k', 'мјузик', 'мјузик'],
    ['љ', 'm ˈɪ l j ə n', 'миљен', 'миљен'],
    ['њ', 'ˈʌ n j ə n', 'ањен', 'ањен'],
    ['ј between и and а', 'p i ˈæ n oʊ', 'пијеноу', 'пијеноу'],
    ['ја at the end after и', 'ˈɪ n d i ə', 'индија', 'индија'],
    ['ио without ј', 'ɹ ˈeɪ d i oʊ', 'рејдиоу', 'рејдиоу'],
    ['в for w', 'w ˈiː k ˌɛ n d', 'викенд', 'викенд'],
    ['в for w after и', 'ˈɛ n i w ʌ n', 'ениван', 'ениван'],
    ['у in a diphthong', 'h ˈaʊ s', 'хаус', 'хаус'],
    ['е for a schwa', 'k ə m p j ˈuː t ə ɹ', 'кемпјутер', 'кемпјутер'],
    ['а for one at the end', 's ˈoʊ f ə', 'соуфа', 'соуфа'],
    ['џ', 'dʒ ˈæ z', 'џез', 'џез'],
    ['тј, as in "тјунинг"', 't j ˈuː n', 'тјун', 'тјун'],
    ['и for ü', 'm ˈʏ n ç ɘ n', 'минхен', 'минхен'],
    ['е for ö', 'k ˈœ l n', 'келн', 'келн'],
  ])('%s: %s', (_rule, ipa, inSerbian, inMacedonian) => {
    expect(spell('cyrillic-serbian', ipa)).toBe(inSerbian);
    expect(spell('cyrillic-macedonian', ipa)).toBe(inMacedonian);
  });

  it.each(['en-us', 'en-gb', 'de-de'] as const)('follow the rules of spelling in the words of %s', (dialect) => {
    const { ipa } = parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8'));
    const all = (variant: 'cyrillic-serbian' | 'cyrillic-macedonian') => {
      const spell = createTransliterator(packFor(variant, dialect));
      return ipa.map((one) => spell(one)?.text ?? '');
    };
    expect(all('cyrillic-serbian').filter((text) => !/^[абвгдђежзијклљмнњопрстћуфхцчџш]+$/.test(text) || /и[аеу]|јј/.test(text))).toEqual([]);
    expect(all('cyrillic-macedonian').filter((text) => !/^[абвгдѓежзѕијклљмнњопрстќуфхцчџш]+$/.test(text) || /и[аеу]|јј/.test(text))).toEqual([]);
  });
});
