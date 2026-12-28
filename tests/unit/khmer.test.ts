import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSample } from '../../src/engine/coverage.ts';
import { packFor } from '../../src/engine/packs/index.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';
import type { Dialect } from '../../src/shared/catalog.ts';

describe('Khmer', () => {
  it.each([
    ['ក before a', 'k ˈɑː', 'កា'],
    ['but គ before i', 'k ˈiː', 'គី'],
    ['a mark that moves ម to the first series', 'm ˈɑː', 'ម៉ា'],
    ['another that moves ស to the second', 's ˈiː', 'ស៊ី'],
    ['a letter below another', 't ɹ ˈeɪ n', 'ត្រេន'],
    ['two of them', 's t ɹ ˈiː t', 'ស្ទ្រីត'],
    ['the series of the stop after ស', 's k ˈuː l', 'ស្គូល'],
    ['ហ្វ for f', 'f ˈeɪ s b ʊ k', 'ហ្វេសប៊ុក'],
    ['ហ្គ for g', 'ɡ ˈoʊ', 'ហ្គូ'],
    ['អ where no consonant comes first', 'ˈæ p', 'អែប'],
    ['អ with a mark before i', 'ˈiː', 'អ៊ី'],
    ['a mark for a short a', 'b ˈʌ s', 'បាស់'],
    ['no sign for the vowel of "hot"', 'h ˈɒ t', 'ហត់', 'en-gb'],
    ['syllables that begin with a consonant', 's ˈɪ t i', 'ស៊ីទី'],
    ['័រ for "-er"', 'k ə m p j ˈuː t ə ɹ', 'គើមព្យូទ័រ'],
    ['no r within a word', 'p ˈɑː ɹ k', 'ប៉ាក'],
    ['but one at its end', 'k ˈɑː ɹ', 'ការ'],
    ['a silent last consonant', 't ˈaɪ m', 'តៃម៍'],
    ['ៅ', 'n ˈaʊ', 'ណៅ'],
    ['យ at the end', 'b ˈɔɪ', 'បយ'],
    ['ា for the last a', 'd ˈeɪ t ə', 'ដេតា'],
    ['but not in British, where it can be "-er"', 'd ˈeɪ t ə', 'ដេទើ', 'en-gb'],
    ['the l of "child"', 'tʃ ˈaɪ l d', 'ឆៃល៍ដ៍'],
    ['a silent r after another consonant', 'ˈɔ ʁ d ʁ', 'អដរ៍', 'fr-fr'],
  ] as [string, string, string, Dialect?][])('%s: %s', (_rule, ipa, expected, dialect) => {
    expect(createTransliterator(packFor('khmer-standard', dialect ?? 'en-us'))(ipa)!.text).toBe(expected);
  });

  it.each(['en-us', 'en-gb', 'de-de', 'it-it', 'fr-fr', 'ru-ru'] as const)('places signs only where they can stand in the words of %s', (dialect) => {
    const { ipa } = parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8'));
    const spell = createTransliterator(packFor('khmer-standard', dialect));
    // Letters below come before a mark for the series, that before the one vowel, and marks for a last consonant after it.
    const word = /^(?:[ក-អ](?:្[ក-ឡ])*[៉៊]?[ា-ៅ័]?[់៍]?)+$/u;
    expect(ipa.map((one) => spell(one)?.text ?? '').filter((text) => text && !word.test(text))).toEqual([]);
  });

  it('writes nearly every word of the samples', () => {
    for (const dialect of ['en-us', 'de-de', 'ru-ru'] as const) {
      const { ipa } = parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8'));
      const spell = createTransliterator(packFor('khmer-standard', dialect));
      expect(ipa.filter((one) => !spell(one)).length / ipa.length, dialect).toBeLessThan(0.05);
    }
  });
});
