import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSample } from '../../src/engine/coverage.ts';
import { packFor } from '../../src/engine/packs/index.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';
import type { Dialect } from '../../src/shared/catalog.ts';

describe('Gurmukhi', () => {
  it.each([
    ['consonants side by side', 's k ˈuː l', 'ਸਕੂਲ'],
    ['an r below k', 'k ɹ ˈɪ k ə t', 'ਕ੍ਰਿਕਟ'],
    ['but not below t', 't ɹ ˈeɪ n', 'ਟਰੇਨ'],
    ['a round sign for a nasal', 'k ə m p j ˈuː t ə ɹ', 'ਕੰਪਿਊਟਰ'],
    ['the same in "London"', 'l ˈʌ n d ə n', 'ਲੰਡਨ'],
    ['a dot after other vowels', 'b ˈæ ŋ k', 'ਬੈਂਕ'],
    ['the sign rather than a letter after other sounds too', 'f ˈaʊ n d', 'ਫ਼ਾਊਂਡ'],
    ['the same in a weak syllable', 's t ˈuː d ə n t', 'ਸਟੂਡੰਟ'],
    ['a letter for n where it has no place of its own', 'ˈɔ n l ˌaɪ n', 'ਔਨਲਾਈਨ'],
    ['a sign for a held consonant after a short vowel', 'b ˈʌ s', 'ਬੱਸ'],
    ['the same after an e', 'n ˈɛ t', 'ਨੈੱਟ'],
    ['but not after an unstressed one', 'm j ˈuː z ɪ k', 'ਮਿਊਜ਼ਿਕ'],
    ['nor after a long one', 'w ˈɜː k', 'ਵਕ', 'en-gb'],
    ['ਈ for the end of a diphthong', 't ˈaɪ m', 'ਟਾਈਮ'],
    ['ਇ before another weak vowel', 'f ˈaɪ ə ɹ', 'ਫ਼ਾਇਰ'],
    ['the same in "science"', 's ˈaɪ ə n s', 'ਸਾਇੰਸ'],
    ['ਊ in "house"', 'h ˈaʊ s', 'ਹਾਊਸ'],
    ['ਵ in "power"', 'p ˈaʊ ə ɹ', 'ਪਾਵਰ'],
    ['ਇ in "point"', 'p ˈɔɪ n t', 'ਪੌਇੰਟ'],
    ['a long a at the end', 'ˈɪ n d i ə', 'ਇੰਡੀਆ'],
    ['a vowel letter after another vowel', 'ɹ ˈeɪ d i oʊ', 'ਰੇਡੀਓ'],
    ['ਯੂ at the start', 'j ˈuː', 'ਯੂ'],
    ['ੀ for a j before other vowels', 'm ˈɪ l j ə n', 'ਮਿਲੀਅਨ'],
    ['ਿਊ for ü', 'm ˈʏ n ç ɘ n', 'ਮਿਊਨਖ਼ੇਨ', 'de-de'],
  ] as [string, string, string, Dialect?][])('%s: %s', (_rule, ipa, expected, dialect) => {
    expect(createTransliterator(packFor('gurmukhi-standard', dialect ?? 'en-us'))(ipa)!.text).toBe(expected.normalize('NFC'));
  });

  it.each(['en-us', 'en-gb', 'de-de', 'it-it', 'fr-fr', 'ru-ru'] as const)('place signs only where they can stand in the words of %s', (dialect) => {
    const { ipa } = parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8'));
    const spell = createTransliterator(packFor('gurmukhi-standard', dialect));
    // A round sign only after a short vowel or ੂ, a dot only after the others, and ੱ only before a consonant.
    const word = /^(?:[ਕ-ਹ]਼?(?:੍ਰ)?(?:[ਿੁੂ]?ੰ?|[ਾੀੇੈੋੌ]ਂ?)(?:ੱ(?=[ਕ-ਹ]))?|[ਾੀੇੈੋੌ]?[ਅਇਉਊ]ੰ?ੱ?|[ਆਈਊਏਐਓਔ]ਂ?ੱ?)+$/u;
    expect(ipa.map((one) => spell(one)?.text ?? 'ਅ').filter((text) => !word.test(text))).toEqual([]);
  });
});
