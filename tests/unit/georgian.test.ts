import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSample } from '../../src/engine/coverage.ts';
import { packFor } from '../../src/engine/packs/index.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';

describe('Georgian', () => {
  it.each([
    ['p, t and k without a breath', 'k ə m p j ˈuː t ə ɹ', 'კემპიუტერ'],
    ['ფ for f', 'f ˈɪ l m', 'ფილმ'],
    ['თ for th', 'θ ˈɪ ŋ k', 'თინკ'],
    ['უ for w', 'w ˈiː k ˌɛ n d', 'უიკენდ'],
    ['ვ for w before უ', 'w ˈʊ d', 'ვუდ'],
    ['ი for j', 'j ˈɔː ɹ k', 'იორკ'],
    ['ჯ', 'dʒ ˈæ z', 'ჯეზ'],
    ['ჰ', 'h ˈaʊ s', 'ჰაუს'],
    ['ე for a schwa', 'b ˈɛ t ə ɹ', 'ბეტერ'],
    ['ა for one at the end', 's ˈoʊ f ə', 'სოუფა'],
    ['იუ for ü', 'm ˈʏ n ç ɘ n', 'მიუნხენ'],
    ['იო for ö', 'k ˈœ l n', 'კიოლნ'],
    ['ხ for ch', 'b ˈa x', 'ბახ'],
  ])('%s: %s', (_rule, ipa, expected) => {
    const dialect = /[ɘœx]/.test(ipa) ? 'de-de' : 'en-us';
    expect(createTransliterator(packFor('georgian-mkhedruli', dialect))(ipa)!.text).toBe(expected);
  });

  it.each(['en-us', 'en-gb', 'de-de'] as const)('uses only letters of today, and no double უ, in the words of %s', (dialect) => {
    const { ipa } = parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8'));
    const spell = createTransliterator(packFor('georgian-mkhedruli', dialect));
    expect(ipa.map((one) => spell(one)?.text ?? '').filter((text) => !/^[ა-ჰ]+$/.test(text) || text.includes('უუ'))).toEqual([]);
  });
});
