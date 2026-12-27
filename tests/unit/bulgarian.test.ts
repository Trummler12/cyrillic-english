import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSample } from '../../src/engine/coverage.ts';
import { packFor } from '../../src/engine/packs/index.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';

const spellFor = (dialect: 'en-us' | 'en-gb' | 'de-de') => createTransliterator(packFor('cyrillic-bulgarian', dialect));

describe('Bulgarian', () => {
  it.each([
    ['ъ for the vowel of "club"', 'k l ˈʌ b', 'клъб'],
    ['ъ for the vowel of "surf"', 's ˈɜː ɹ f', 'сърф'],
    ['ър for "-er"', 'k ə m p j ˈuː t ə ɹ', 'къмпютър'],
    ['а at the end, where no ъ stands', 's ˈoʊ f ə', 'соуфа'],
    ['у for w', 'w ˈiː k ˌɛ n d', 'уикенд'],
    ['дж', 'dʒ ˈæ z', 'джез'],
    ['ю after a consonant without ь', 'm j ˈuː z ɪ k', 'мюзик'],
    ['йо', 'j ˈɔː ɹ k', 'йорк'],
    ['ьо', 'k ˈœ l n', 'кьолн'],
    ['ю for ü', 'm ˈʏ n ç ɘ n', 'мюнхен'],
    ['щ for sh and t', 'ʃ t ʁ ˈaː s ɘ', 'щрасе'],
    ['ъ after й', 'f ˈaɪ ə ɹ', 'файър'],
    ['ъ after a vowel', 'p ˈaʊ ə ɹ', 'пауър'],
    ['ъ after у', 'w ˈɜː ɹ l d', 'уърлд'],
    ['йъ', 'j ˈʌ ŋ', 'йънг'],
    ['no я for two vowels', 's ˈɪ ɹ i ə s', 'сириъс'],
    ['уа for the sounds of "one"', 'w ˈʌ n', 'уан'],
    ['ьо in English', 'f j ˈɔː ɹ d', 'фьорд'],
    ['оу in British', 'n ˈəʊ', 'ноу'],
  ])('%s: %s', (_rule, ipa, expected) => {
    const dialect = /[ɘœʁ]/.test(ipa) ? 'de-de' : ipa.includes('əʊ') ? 'en-gb' : 'en-us';
    expect(spellFor(dialect)(ipa)!.text).toBe(expected);
  });

  it.each([
    ['Nation', 'n a ts j ˈoː n', 'национ'],
    ['Radio', 'ʁ ˈaː d j o', 'радио'],
  ])('writes ио in German: %s', (_word, ipa, expected) => expect(spellFor('de-de')(ipa)!.text).toBe(expected));

  it.each(['en-us', 'en-gb', 'de-de'] as const)('follows the rules of spelling in the words of %s', (dialect) => {
    const spell = spellFor(dialect);
    const { ipa } = parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8'));
    expect(ipa.map((one) => spell(one)?.text ?? '').filter((text) => !/^[а-ъьюя]+$/.test(text) || /ъ$|^ь|ь[^о]|йа/.test(text))).toEqual([]);
  });
});
