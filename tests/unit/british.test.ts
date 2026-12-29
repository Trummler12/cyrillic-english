import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { likeItsBase, readBritish } from '../../scripts/dict/en-wiktionary.ts';
import { parseDictionary } from '../../src/lang/dictionary.ts';

const entry = (text: string, ...tags: string[]) => ({ ipa: [{ text, tags }] });

describe('British entries of Wiktionary', () => {
  it.each([
    ['/ˈmɑː.kɪt/', 'm ˈɑː k ɪ t'],
    ['/ˈkʌlə(ɹ)/', 'k ˈʌ l ə'],
    ['/d͡ʒoʊˈhænɪsbɜːrɡ/', 'dʒ əʊ h ˈæ n ɪ s b ɜː ɡ'],
    ['/ˈvɪɹjʊlənt/', 'v ˈɪ ɹ j ʊ l ə n t'],
    ['/ˈtəːnstaɪl/', 't ˈɜː n s t aɪ l'],
    ['/ˈwɒɹɪŋtən/', 'w ˈɒ ɹ ɪ ŋ t ə n'],
    ['/ˌɛkskəˈveɪʃn/', 'ˌɛ k s k ə v ˈeɪ ʃ ə n'],
    ['/ˈmɒɹəlɪzm/', 'm ˈɒ ɹ ə l ɪ z ə m'],
    ['/ˈvaɪ̯n/', 'v ˈaɪ n'],
    ['/ˈsaj.kəw/', 's ˈaɪ k əʊ'],
    ['/tʃɪn/', 'tʃ ˈɪ n'],
    ['/luː(d)ʒ/', 'l ˈuː dʒ'],
    ['/ˈnʌt.ʃɛl/', 'n ˈʌ t ʃ ɛ l'],
    ['/mjuːˈziːəm/', 'm j uː z ˈɪə m'],
    ['/ˈbed/', 'b ˈɛ d'],
    ['/ˈhæpɪ/', 'h ˈæ p i'],
    ['/ˈbɒtl̩/', 'b ˈɒ t ə l'],
  ])('reads %s as %s', (text, ipa) => expect(readBritish(entry(text, 'UK'))).toBe(ipa));

  it('leaves out other accents, details of speakers and words without a stress', () => {
    expect(readBritish(entry('/ˈbæθ/', 'General-American'))).toBeNull();
    expect(readBritish(entry('[ˈbɑːθ]', 'UK'))).toBeNull();
    expect(readBritish(entry('/dʒɛnəɹəlaɪzd/', 'UK'))).toBeNull();
    expect(readBritish(entry('/ˈblʌndəː/', 'UK'))).toBeNull();
  });
});

describe('forms of words', () => {
  const us = new Map([['bath', ['b ˈæ θ']], ['color', ['k ˈʌ l ə ɹ']], ['use', ['j ˈuː s', 'j ˈuː z']], ['wick', ['w ˈɪ k']]]);
  const gb = new Map([['bath', ['b ˈɑː θ']], ['color', ['k ˈʌ l ə']], ['use', ['j ˈuː s', 'j ˈuː z']], ['wick', ['w ˈɪ k']]]);
  const like = (word: string, american: string) => likeItsBase(word, american, us, (base) => gb.get(base));

  it('take over the vowels', () => expect(like('baths', 'b ˈæ θ s')).toBe('b ˈɑː θ s'));
  it('bring back an r before a vowel', () => {
    expect(like('coloring', 'k ˈʌ l ə ɹ ɪ ŋ')).toBe('k ˈʌ l ə ɹ ɪ ŋ');
    expect(like('colors', 'k ˈʌ l ə ɹ z')).toBe('k ˈʌ l ə z');
  });
  it('do not take over a word without a main stress', () => {
    expect(likeItsBase('nominees', 'n ˌɑː m ə n ˈiː z', new Map([['nominee', ['n ˌɑː m ə n ˈiː']]]), () => ['n ˌɒ m ɪ n i'])).toBeNull();
  });
  it('are left alone if the word has several readings or sounds different', () => {
    expect(like('uses', 'j ˈuː z ɪ z')).toBeNull();
    expect(like('wicked', 'w ˈɛ k ɪ d')).toBeNull();
  });
});

it('gives British English its own pronunciation of words that Britfone lacks', () => {
  const dict = parseDictionary(readFileSync(new URL('../../public/dict/en-gb.tsv', import.meta.url), 'utf8'));
  expect(['cyrillic', 'baths', 'carpentry', 'goethe'].map((word) => dict.get(word))).toEqual(['s ɪ ɹ ˈɪ l ɪ k', 'b ˈɑː θ s', 'k ˈɑː p ɪ n t ɹ i', 'ɡ ˈɜː t ə']);
});
