import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSample } from '../../src/engine/coverage.ts';
import { packFor } from '../../src/engine/packs/index.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';

describe('Gujarati', () => {
  it.each([
    ['joined consonants', 's k ˈuː l', 'સ્કૂલ'],
    ['parts of a word side by side', 'f ˈʊ t b ˌɔː l', 'ફુટબૉલ'],
    ['a sign made for the a of "bank"', 'b ˈæ ŋ k', 'બૅંક'],
    ['the letter for it', 'ˈæ p ə l', 'ઍપલ'],
    ['ઑ', 'ˈɔ f ɪ s', 'ઑફિસ'],
    ['ઝ for z, without a dot', 'm j ˈuː z ɪ k', 'મ્યુઝિક'],
    ['જ for the j of "jazz"', 'dʒ ˈæ z', 'જૅઝ'],
    ['ખ for ch in German', 'b ˈa x', 'બાખ', 'de-de'],
    ['ઇયા', 'ˈɪ n d i ə', 'ઇન્ડિયા'],
    ['ઇયો, also after the short i of British English', 'ɹ ˈeɪ d ɪ əʊ', 'રેડિયો', 'en-gb'],
    ['a letter for n and m, but a dot before k and g', 's ˈɛ n t ə ɹ', 'સેન્ટર'],
    ['the same after a diphthong', 'f ˈaɪ n d', 'ફાઇન્ડ'],
    ['a short u after y', 'j ˌuː n ɪ v ˈɜː ɹ s ɪ t i', 'યુનિવર્સિટી'],
    ['a long one at the end', 'f j ˈuː', 'ફ્યૂ'],
    ['bs side by side', 'w ˈɛ b s ˌaɪ t', 'વેબસાઇટ'],
    ['nl side by side', 'ˈoʊ n l i', 'ઓનલી'],
    ['ઇયો in German', 'm ɪ l j ˈoː n', 'મિલિયોન', 'de-de'],
    ['ઈ at the end', 'm ˈaɪ', 'માઈ'],
  ] as [string, string, string, ('en-gb' | 'de-de')?][])('%s: %s', (_rule, ipa, expected, dialect) => {
    expect(createTransliterator(packFor('gujarati-standard', dialect ?? 'en-us'))(ipa)!.text).toBe(expected);
  });

  it.each(['en-us', 'en-gb', 'de-de'] as const)('has only letters that exist, and signs only after consonants, in the words of %s', (dialect) => {
    const { ipa } = parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8'));
    const spell = createTransliterator(packFor('gujarati-standard', dialect));
    const word = /^(?:(?:[અ-ઔ]|(?:[ક-હ]્)*[ક-હ][ા-ૌ]?)ં?)+$/u;
    expect(ipa.map((one) => spell(one)?.text ?? '').filter((text) => !word.test(text) || /\p{Cn}/u.test(text))).toEqual([]);
  });
});
