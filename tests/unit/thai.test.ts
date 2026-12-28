import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSample } from '../../src/engine/coverage.ts';
import { packFor } from '../../src/engine/packs/index.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';

describe('Thai', () => {
  it.each([
    ['a vowel before its consonant', 'ɡ ˈeɪ m', 'เกม'],
    ['one before two consonants', 'p ɹ ˈeɪ', 'เพร'],
    ['one around its consonant', 'h ˈaʊ s', 'เฮาส์'],
    ['อ where no consonant comes first', 'ˈɪ ŋ ɡ l ɪ ʃ', 'อิงกลิช'],
    ['no breath after ส, and the vowel after it', 's p ˈeɪ n', 'สเปน'],
    ['ตร after ส', 's t ɹ ˈiː t', 'สตรีต'],
    ['a silent consonant after ไ', 't ˈaɪ m', 'ไทม์'],
    ['a silent last consonant', 'b ˈæ ŋ k', 'แบงก์'],
    ['the r of "-er"', 'k ə m p j ˈuː t ə ɹ', 'เคิมพิวเทอร์'],
    ['the r of "beer"', 'b ˈɪ ɹ', 'เบียร์'],
    ['short and long vowels', 's ˈɪ t i', 'ซิที'],
    ['a short vowel with a consonant after it', 'n ˈɛ t', 'เน็ต'],
    ['ควี', 'k w ˈiː n', 'ควีน'],
    ['บอย', 'b ˈɔɪ', 'บอย'],
    ['no ัว, which is "ua", in "about"', 'ə b ˈaʊ t', 'อะเบาต์'],
    ['but in "tour"', 't ˈʊ ɹ', 'ทัวร์'],
    ['the l of "child"', 'tʃ ˈaɪ l d', 'ไชล์ด์'],
    ['"ear"', 'ˈɪ ɹ', 'เอียร์'],
    ['อะ at the start', 'ə ɡ ˈɛ n', 'อะเก็น'],
    ['but a long vowel in "early"', 'ˈɜː ɹ l i', 'เออร์ลี'],
    ['an r that is heard', 'w ˈɜː ɹ i', 'เวอร์รี'],
    ['า for the last a', 'd ˈeɪ t ə', 'เดทา'],
    ['เ-า in German', 'f ɛ ɐ k ˈaʊ f ɘ n', 'เฟอะเคาเฟน', 'de-de'],
    ['เ-ิ for ö', 'k ˈœ l n', 'เคิลน์'],
    ['the zw of German', 'ts v ˈaɪ', 'ไซว'],
  ] as [string, string, string, 'de-de'?][])('%s: %s', (_rule, ipa, expected, language) => {
    const dialect = language ?? (/œ|ts v/.test(ipa) ? 'de-de' : 'en-us');
    expect(createTransliterator(packFor('thai-standard', dialect))(ipa)!.text).toBe(expected);
  });

  it.each(['en-us', 'en-gb', 'de-de'] as const)('places each vowel correctly in the words of %s', (dialect) => {
    const { ipa } = parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8'));
    const spell = createTransliterator(packFor('thai-standard', dialect));
    // Only Thai signs, none without a consonant, and no two on one.
    const word = /^(?:[เแโไ]?[ก-ฮ][็ัิีึืุู]?์?[ะา]?)+$/u;
    expect(ipa.map((one) => spell(one)?.text ?? '').filter((text) => !word.test(text))).toEqual([]);
  });
});
