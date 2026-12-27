import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSample } from '../../src/engine/coverage.ts';
import { cyrillicBulgarian } from '../../src/engine/packs/cyrillic-bulgarian.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';

const spell = createTransliterator(cyrillicBulgarian);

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
    ['no я after й', 'f ˈaɪ ə ɹ', 'фаяр'],
    ['оу in British', 'n ˈəʊ', 'ноу'],
  ])('%s: %s', (_rule, ipa, expected) => expect(spell(ipa)!.text).toBe(expected));

  it.each(['en-us', 'en-gb', 'de-de'])('follows the rules of spelling in the words of %s', (dialect) => {
    const { ipa } = parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8'));
    expect(ipa.map((one) => spell(one)?.text ?? '').filter((text) => !/^[а-ъьюя]+$/.test(text) || /ъ$|^ь|ь[^о]|й[аъ]/.test(text))).toEqual([]);
  });
});
