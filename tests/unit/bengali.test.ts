import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSample } from '../../src/engine/coverage.ts';
import { packFor } from '../../src/engine/packs/index.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';

describe('Bengali', () => {
  it.each([
    ['the vowel that each consonant has', 'ˈɔ f ɪ s', 'অফিস'],
    ['consonants without a vowel between them', 's k ˈuː l', 'স্কুল'],
    ['parts of a word side by side', 'f ˈʊ t b ˌɔː l', 'ফুটবল'],
    ['a sign of two letters for æ', 'b ˈæ ŋ k', 'ব্যাংক'],
    ['a joiner before it after র', 'ɹ ˈæ m', 'র\u200d্যাম'],
    ['but none after another consonant', 'ɡ ɹ ˈæ n d', 'গ্র্যান্ড'],
    ['another ng before a vowel', 's ˈɪ ŋ ə ɹ', 'সিঙার'],
    ['ই in a diphthong', 't ˈaɪ m', 'টাইম'],
    ['য় before another vowel', 'f ˈaɪ ə ɹ', 'ফায়ার'],
    ['য় at the end of "boy"', 'b ˈɔɪ', 'বয়'],
    ['য় after an i', 'ˈɪ n d i ə', 'ইন্ডিয়া'],
    ['ও after an i', 'ɹ ˈeɪ d i oʊ', 'রেডিও'],
    ['ওয় for w', 'n ˈɛ t w ˌɜː ɹ k', 'নেটওয়ার্ক'],
    ['উই for wi', 'w ˈiː k ˌɛ n d', 'উইকেন্ড'],
    ['the same after a consonant', 'k w ˈiː n', 'কুইন'],
    ['উ for wu', 'w ˈʊ d', 'উড'],
    ['no sign in "-tion"', 's t ˈeɪ ʃ ə n', 'স্টেশন'],
    ['few letters joined inside a word', 'm ˈaɪ k ɹ ə s ˌɔ f t', 'মাইক্রাসফট'],
    ['nor at the end of a part', 'w ˈɛ b s ˌaɪ t', 'ওয়েবসাইট'],
    ['ওয় after most consonants', 'n ˈɔː ɹ w eɪ', 'নরওয়ে'],
    ['but a sign at the start', 'k w ˈaɪ t', 'কোয়াইট'],
    ['ঞ before ch and j', 'tʃ ˈeɪ n dʒ', 'চেঞ্জ'],
    ['but not before z', 'm ˈiː n z', 'মিনজ'],
    ['the joiner after a letter that stands apart', 'k ˈɑː n ɹ æ d', 'কানর\u200d্যাড'],
    ['ৎস', 'ts ˈaɪ t', 'ৎসাইট', 'de-de'],
    ['ও for ö', 'k ˈœ l n', 'কোলন', 'de-de'],
  ] as [string, string, string, 'de-de'?][])('%s: %s', (_rule, ipa, expected, language) => {
    expect(createTransliterator(packFor('bengali-standard', language ?? 'en-us'))(ipa)!.text).toBe(expected.normalize('NFC'));
  });

  it.each(['en-us', 'en-gb', 'de-de'] as const)('places signs only after consonants in the words of %s', (dialect) => {
    const { ipa } = parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8'));
    const spell = createTransliterator(packFor('bengali-standard', dialect));
    // Letters for vowels, or consonants with at most one sign, where ্যা counts as one, as does র with its joiner.
    const word = /^(?:ৎ|(?:অ্যা|র\u200d্যা|[অ-ঔ]|(?:[ক-হ]়?্)*[ক-হ]়?(?:্যা|[া-ৌ])?)ং?)+$/u;
    const all = ipa.map((one) => (spell(one)?.text ?? '').normalize('NFC'));
    expect(all.filter((text) => !word.test(text))).toEqual([]);
    // The র would move above the next letter, and nothing can be joined to য়.
    expect(all.filter((text) => /(?:^|[^্])র্য|য়্/u.test(text))).toEqual([]);
  });
});
