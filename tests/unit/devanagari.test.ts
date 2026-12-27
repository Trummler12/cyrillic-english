import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSample } from '../../src/engine/coverage.ts';
import { packFor } from '../../src/engine/packs/index.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';

// Compared without the dot of फ़ being one character or two.
const plain = (text: string) => text.normalize('NFC');

describe('Hindi', () => {
  it.each([
    ['the vowel that each consonant has', 'b ˈʌ t', 'बट'],
    ['a sign for another vowel', 'ɡ ˈʊ d', 'गुड'],
    ['letters for vowels at the start', 'ˈɪ ŋ ɡ l ɪ ʃ', 'इंग्लिश'],
    ['consonants without a vowel between them', 's k ˈuː l', 'स्कूल'],
    ['a dot for a nasal before a stop', 'w ˈiː k ˌɛ n d', 'वीकेंड'],
    ['one for m before p', 'k ə m p j ˈuː t ə ɹ', 'कंप्यूटर'],
    ['f', 'f ˈæ m ə l i', 'फ़ैमली'],
    ['z', 'm j ˈuː z ɪ k', 'म्यूज़िक'],
    ['long and short vowels', 's ˈɪ t i', 'सिटी'],
    ['one letter for the diphthong of "game"', 'ɡ ˈeɪ m', 'गेम'],
    ['one letter for the diphthong of "boat"', 'b ˈoʊ t', 'बोट'],
    ['two for those of "time"', 't ˈaɪ m', 'टाइम'],
    ['and "house"', 'h ˈaʊ s', 'हाउस'],
    ['य at the end of "boy"', 'b ˈɔɪ', 'बॉय'],
    ['इया at the end', 'ˈɪ n d i ə', 'इंडिया'],
    ['इयो', 'ɹ ˈeɪ d i oʊ', 'रेडियो'],
    ['parts of a word side by side in "website"', 'w ˈɛ b s ˌaɪ t', 'वेबसाइट'],
    ['and in "online"', 'ˈɔ n l ˌaɪ n', 'ऑनलाइन'],
    ['the same after a short i', 'ɹ ˈeɪ d ɪ oʊ', 'रेडियो'],
    ['a vowel letter of its own for "office"', 'ˈɔ f ɪ s', 'ऑफ़िस'],
    ['इयो in German', 'm ɪ l j ˈoː n', 'मिलियोन', 'de-de'],
    ['इया in German', 'j ˈuː l j a', 'यूलिया', 'de-de'],
    ['parts of a word side by side', 'f ˈʊ t b ˌɔː l', 'फ़ुटबॉल'],
    ['the same before w', 'n ˈɛ t w ˌɜː ɹ k', 'नेटवर्क'],
    ['but joined elsewhere', 'd ˈɑː k t ə ɹ', 'डाक्टर'],
    ['ई at the end of "my"', 'm ˈaɪ', 'माई'],
    ['no second i in "trying"', 't ɹ ˈaɪ ɪ ŋ', 'ट्राइंग'],
    ['व before a vowel', 'ˈɛ n i w ˌeɪ', 'एनीवे'],
    ['no double य', 'j ˈʏ ŋ ɐ', 'यूंगा', 'de-de'],
    ['यू for ü', 'm ˈʏ n ç ɘ n', 'म्यून्ख़ेन'],
  ] as [string, string, string, 'de-de'?][])('%s: %s', (_rule, ipa, expected, language) => {
    const dialect = language ?? (/[ɘœ]/.test(ipa) ? 'de-de' : 'en-us');
    expect(createTransliterator(packFor('devanagari-hindi', dialect))(ipa)!.text).toBe(plain(expected));
  });

  it.each(['en-us', 'en-gb', 'de-de'] as const)('places signs only after consonants in the words of %s', (dialect) => {
    const { ipa } = parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8'));
    const spell = createTransliterator(packFor('devanagari-hindi', dialect));
    // A syllable is a letter for a vowel, or consonants with at most one sign. Only the last consonants have no vowel.
    const word = /^(?:(?:[अ-औ]|(?:[क-ह]़?्)*[क-ह]़?[ा-ौ]?)ं?)+$/u;
    expect(ipa.map((one) => (spell(one)?.text ?? '').normalize('NFD')).filter((text) => !word.test(text))).toEqual([]);
  });
});
