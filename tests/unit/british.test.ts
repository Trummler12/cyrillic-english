import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { australian, newZealand, scottish } from '../../scripts/dict/en-accents.ts';
import { likeItsBase, readBritish } from '../../scripts/dict/en-wiktionary.ts';
import { withoutWritten } from '../../src/engine/phonemes.ts';
import { packFor } from '../../src/engine/packs/index.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';
import { homographWords, matches, type Sound, soundsOf } from '../../src/lang/en/homographs.ts';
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

describe('other accents', () => {
  it.each([
    ['face', 'f ˈeɪ s', 'f ˈæ j s', 'f ˈæ j s'],
    ['fish', 'f ˈɪ ʃ', 'f ˈɪ ʃ', 'f ˈə ʃ'],
    ['bad', 'b ˈæ d', 'b ˈæ d', 'b ˈɛ d'],
    ['home', 'h ˈəʊ m', 'h ˈə w m', 'h ˈɐ w m'],
    ['bird', 'b ˈɜː d', 'b ˈɜː d', 'b ˈøː d'],
  ])('%s in Australia and New Zealand', (_word, british, au, nz) => expect([australian(british), newZealand(british)]).toEqual([au, nz]));

  it.each([
    ['home', 'h ˈəʊ m', 'h ˈoʊ m', 'h ˈo m'],
    ['bird', 'b ˈɜː d', 'b ˈɜː ɹ d', 'b ˈɪ ɹ d'],
    ['heard', 'h ˈɜː d', 'h ˈɜː ɹ d', 'h ˈɛ ɹ d'],
    ['word', 'w ˈɜː d', 'w ˈɜː ɹ d', 'w ˈʌ ɹ d'],
    ['water', 'w ˈɔː t ə', 'w ˈɔː t ə ɹ', 'w ˈɔ t ə ɹ'],
    ['carry', 'k ˈæ ɹ i', 'k ˈæ ɹ i', 'k ˈa ɹ e'],
    ['media', 'm ˈiː d ɪə', 'm ˈiː d i ə', 'm ˈi d e ə'],
  ])('%s in Scotland', (word, british, american, expected) => expect(scottish(word, british, american)).toBe(expected));

  it('is unknown in Scotland if British and American differ by more than the accent', () => {
    expect(scottish('laboratory', 'l ə b ˈɒ ɹ ə t ɹ i', 'l ˈæ b ɹ ə t ˌɔː ɹ i')).toBe('l ə b ˈɔ ɹ ə t ɹ e');
    expect(scottish('lieutenant', 'l ɛ f t ˈɛ n ə n t', 'l uː t ˈɛ n')).toBeNull();
  });

  const read = (dialect: string) => parseDictionary(readFileSync(new URL(`../../public/dict/${dialect}.tsv`, import.meta.url), 'utf8'));
  it('leaves slips of authors and weak forms to the table', () => {
    expect(['ankle', 'choose', 'there'].map((word) => read('en-au').get(word))).toEqual(['ˈæ ŋ k ə l', 'tʃ ˈʉː z', 'ð ˈeː']);
    expect(['peer', 'choose'].map((word) => read('en-nz').get(word))).toEqual(['p ˈɪə', 'tʃ ˈʉː z']);
    expect(['caring', 'action', 'loch'].map((word) => withoutWritten(read('en-sct').get(word)!))).toEqual(['k ˈe ɹ ɪ ŋ', 'ˈa k ʃ ə n', 'l ˈɔ x']);
  });
  it.each(['cyrillic-russian', 'cyrillic-serbian', 'cyrillic-bulgarian', 'georgian-mkhedruli'] as const)('hears an u in "do" and "shoe" in %s', (script) => {
    const [ours, usual] = (['en-au', 'en-us'] as const).map((dialect) => createTransliterator(packFor(script, dialect)));
    expect(['d ˈʉː', 'ʃ ˈʉː'].map((ipa) => ours!(ipa)?.text)).toEqual(['d ˈuː', 'ʃ ˈuː'].map((ipa) => usual!(ipa)?.text));
  });

  const british = parseDictionary(readFileSync(new URL('../../public/dict/en-gb.tsv', import.meta.url), 'utf8'));
  it.each(['en-au', 'en-nz', 'en-sct'])('tells readings apart in %s as in British', (dialect) => {
    const dict = parseDictionary(readFileSync(new URL(`../../public/dict/${dialect}.tsv`, import.meta.url), 'utf8'));
    const at = (from: typeof dict, word: string, sound: Sound): number => (from.get(word) ?? '').split('|').findIndex((ipa) => ipa !== '' && matches(ipa, sound));
    const other = homographWords().filter((word) => soundsOf(word).some((sound) => at(british, word, sound) !== at(dict, word, sound)));
    // The vowel at the end of the plural is one of its own in British.
    expect(other).toEqual(dialect === 'en-sct' ? ['analyses'] : []);
  });
});

it('gives British English its own pronunciation of words that Britfone lacks', () => {
  const dict = parseDictionary(readFileSync(new URL('../../public/dict/en-gb.tsv', import.meta.url), 'utf8'));
  expect(['cyrillic', 'baths', 'carpentry', 'goethe'].map((word) => withoutWritten(dict.get(word)!))).toEqual(['s ɪ ɹ ˈɪ l ɪ k', 'b ˈɑː θ s', 'k ˈɑː p ɪ n t ɹ i', 'ɡ ˈɜː t ə']);
});
