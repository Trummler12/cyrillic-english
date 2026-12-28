import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSample } from '../../src/engine/coverage.ts';
import { packFor } from '../../src/engine/packs/index.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';
import type { Dialect } from '../../src/shared/catalog.ts';

describe('Sinhala', () => {
  it.each([
    ['consonants side by side', 'n ˈɛ t w ˌɜː k', 'නෙට්වක්', 'en-gb'],
    ['an r joined to the letter before', 't ɹ ˈeɪ n', 'ට්\u200dරේන්'],
    ['but not after an n', 'h ˈɛ n ɹ i', 'හෙන්රි'],
    ['a letter for the a of "bank"', 'b ˈæ ŋ k', 'බැංක්'],
    ['no sign for a short a', 'b ˈʌ s', 'බස්'],
    ['a long a at the end', 'ˈɪ n d i ə', 'ඉන්ඩියා'],
    ['short and long i', 's ˈɪ t i', 'සිටි'],
    ['the same in "street"', 's t ɹ ˈiː t', 'ස්ට්\u200dරීට්'],
    ['a short i before another vowel', 'm a r ˈiː a', 'මරියා', 'it-it'],
    ['short e', 'b ˈɛ t ə ɹ', 'බෙටර්'],
    ['long e', 'f ˈeɪ s', 'ෆේස්'],
    ['long o', 'h oʊ t ˈɛ l', 'හෝටෙල්'],
    ['යි for the end of a diphthong', 't ˈaɪ m', 'ටයිම්'],
    ['the same at the end of a word', 'b ˈɔɪ', 'බොයි'],
    ['but ය before a vowel', 'f ˈaɪ ə ɹ', 'ෆයර්'],
    ['වු in "house"', 'h ˈaʊ s', 'හවුස්'],
    ['ව් in "now"', 'n ˈaʊ', 'නව්'],
    ['and ව in "power"', 'p ˈaʊ ə ɹ', 'පවර්'],
    ['ියු for "computer"', 'k ə m p j ˈuː t ə ɹ', 'කම්පියුටර්'],
    ['යූ at the start', 'j ˈuː', 'යූ'],
    ['ය after a round vowel before i', 'ɡ ˈoʊ ɪ ŋ', 'ගෝයිං'],
    ['ව before others', 'n ˈoʊ ə', 'නෝවා'],
    ['a letter for ŋ before a vowel', 's ˈɪ ŋ ə ɹ', 'සිංගර්'],
    ['ෂ for the sound in "vision"', 'v ˈɪ ʒ ə n', 'විෂන්'],
    ['ියු for ü', 'm ˈʏ n ç ɘ n', 'මියුන්ඛෙන්', 'de-de'],
    ['ේ at the end in German', 'n ˈɔɪ ɘ', 'නොයේ', 'de-de'],
  ] as [string, string, string, Dialect?][])('%s: %s', (_rule, ipa, expected, dialect) => {
    expect(createTransliterator(packFor('sinhala-standard', dialect ?? 'en-us'))(ipa)!.text).toBe(expected);
  });

  it.each(['en-us', 'en-gb', 'de-de', 'it-it', 'fr-fr', 'ru-ru'] as const)('place signs only after consonants in the words of %s', (dialect) => {
    const { ipa } = parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8'));
    const spell = createTransliterator(packFor('sinhala-standard', dialect));
    const syllable = /^(?:(?:^[අ-ඖ]|(?:[ක-ෆ]්(?:\u200d(?=ර))?)*[ක-ෆ][ා-ෞ]?)ං?|(?:[ක-ෆ]්(?:\u200d(?=ර))?)+)+$/u;
    expect(ipa.map((one) => spell(one)?.text ?? 'අ').filter((text) => !syllable.test(text))).toEqual([]);
  });
});
