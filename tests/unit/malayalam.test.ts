import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSample } from '../../src/engine/coverage.ts';
import { packFor } from '../../src/engine/packs/index.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';
import type { Dialect } from '../../src/shared/catalog.ts';

describe('Malayalam', () => {
  it.each([
    ['joined consonants, and ൾ after u', 's k ˈuː l', 'സ്കൂൾ'],
    ['a double t after u, and മ്പ', 'k ə m p j ˈuː t ə ɹ', 'കമ്പ്യൂട്ടർ'],
    ['another double t after other vowels', 's ˈɪ t i', 'സിറ്റി'],
    ['a double k at the end', 'b ˈʊ k', 'ബുക്ക്'],
    ['a single one after a weak i', 'm j ˈuː z ɪ k', 'മ്യൂസിക്'],
    ['a single p after ർ', 'l ˈɪ v ə ɹ p ˌuː l', 'ലിവർപൂൾ'],
    ['a single k before another consonant', 'm ˈaɪ k ɹ oʊ', 'മൈക്രോ'],
    ['a t after s', 's t ˈɑː l ɪ n', 'സ്റ്റാലിൻ'],
    ['but another one before r', 's t ɹ ˈiː t', 'സ്ട്രീറ്റ്'],
    ['letters side by side after a double one', 'n ˈɛ t w ɜː ɹ k', 'നെറ്റ്‌വർക്ക്'],
    ['ന്റ', 'ˈɪ n t ə ɹ n ˌɛ t', 'ഇന്റർനെറ്റ്'],
    ['ണ്ട', 'l ˈʌ n d ə n', 'ലണ്ടൻ'],
    ['but ൻഡ after i', 'ˈɪ n d i ə', 'ഇൻഡിയ'],
    ['ങ്ക', 'b ˈæ ŋ k', 'ബാങ്ക്'],
    ['ങ at the end, and യ between vowels', 'ɡ ˈoʊ ɪ ŋ', 'ഗോയിങ്'],
    ['വ after o', 'n ˈoʊ ə', 'നോവ'],
    ['ം at the end', 't ˈaɪ m', 'ടൈം'],
    ['യ for ai before a vowel', 'f ˈaɪ ə ɹ', 'ഫയർ'],
    ['വ for au before a vowel', 'p ˈaʊ ə ɹ', 'പവർ'],
    ['a sign for au', 'h ˈaʊ s', 'ഹൗസ്'],
    ['no r before l', 'w ˈɜː ɹ l d', 'വേൾഡ്'],
    ['no sign for the last a', 'k ˈæ n ə d ə', 'കാനഡ'],
    ['a double ത at the end', 's ˈaʊ θ', 'സൗത്ത്'],
    ['a single one after another consonant', 's ˈɪ k s θ', 'സിക്സ്ത്'],
    ['ത്സ for a German z', 'ts ˈaɪ t', 'ത്സൈറ്റ്', 'de-de'],
    ['യൂ for ü', 'm ˈyː d ə', 'മ്യൂഡ', 'de-de'],
  ] as [string, string, string, Dialect?][])('%s: %s', (_rule, ipa, expected, dialect) => {
    expect(createTransliterator(packFor('malayalam-standard', dialect ?? 'en-us'))(ipa)!.text).toBe(expected);
  });

  it.each(['en-us', 'en-gb', 'de-de', 'it-it', 'fr-fr', 'ru-ru'] as const)('places signs only where they can stand in the words of %s', (dialect) => {
    const { ipa } = parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8'));
    const spell = createTransliterator(packFor('malayalam-standard', dialect));
    // Consonants joined by the mark, then one sign or the mark at the end; letters without a vowel only after a vowel.
    const word = /^(?:[അആഇഈഉഊഎഏഐഓഔ][ംൻൺർൽൾ]*|[ക-ഹ](?:്\u200c?[ക-ഹ])*(?:്$|[ാിീുൂെേൈോൗ]?[ംൻൺർൽൾ]*(?:[യവ]്)?))+$/u;
    expect(ipa.map((one) => spell(one)?.text ?? 'അ').filter((text) => !word.test(text))).toEqual([]);
  });
});
