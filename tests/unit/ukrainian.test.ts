import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cyrillicUkrainian } from '../../src/engine/packs/cyrillic-ukrainian.ts';
import { BONUSES } from '../../src/engine/packs/index.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';
import { defaultMatchOf } from '../../src/shared/catalog.ts';

const respell = createTransliterator(cyrillicUkrainian);

describe('Ukrainian', () => {
  it.each([
    ['и for a short i', 'ʃ ˈɪ p', 'шип'],
    ['і for a long one', 'ʃ ˈiː p', 'шіп'],
    ['і at the start, where и does not stand', 'ˈɪ n t uː', 'інту'],
    ['і before a vowel, where и does not stand', 'b ɪ ˈɑː n d', 'біанд'],
    ['ї after a vowel', 'n ˌaɪ ˈiː v', 'наїв'],
    ['ї after a vowel', 'ɡ ˈoʊ ɪ ŋ', 'ґоуїнґ'],
    ['й at the end of a diphthong', 'm ˈaɪ', 'май'],
    ['е without a j', 'b ˈɛ d', 'бед'],
    ['є with a j', 'j ˈɛ s', 'єс'],
    ['ї with a j', 'j ˈɪ ɹ', 'їр'],
    ['ґ for g', 'ɡ ˈʊ d', 'ґуд'],
    ['г for h', 'h ˈaʊ s', 'гаус'],
    ['в for w', 'w ˈiː k ˌɛ n d', 'вікенд'],
    ['в for w after a consonant', 'k w ˈɪ k', 'квик'],
    ['у for w after a vowel', 'ʃ ˈoʊ', 'шоу'],
    ['е for the vowel of "bird"', 's ˈɜː ɹ f ɪ ŋ', 'серфинґ'],
    ['нк for ŋ and k', 'b ˈæ ŋ k', 'бенк'],
    ['т for th, as names have it', 's ˈʌ m θ ɪ ŋ', 'самтинґ'],
    ['an apostrophe after a hard consonant', 'm j ˈuː z ɪ k', 'м’юзик'],
    ['no apostrophe after a soft one', 'v ˈæ l j uː', 'велью'],
    ['я after a diphthong', 'f ˈaɪ ə ɹ', 'фаяр'],
    ['both vowels, if the second is stressed', 'k ɹ i ˈeɪ t', 'кріейт'],
  ])('%s: %s', (_rule, ipa, expected) => expect(respell(ipa)!.text).toBe(expected));

  it.each([['θ ˈɪ ŋ'], ['ð ˈɪ s'], ['ð ə']])('rates %s as no good match, as its letters for th are only the usual ones', (ipa) => {
    expect(respell(ipa)!.match).toBeLessThan(defaultMatchOf('en-us', 'cyrillic-ukrainian') / 100);
  });

  it.each(['en-us', 'en-gb'] as const)('follows the rules of spelling in every word of %s', (dialect) => {
    const words = readFileSync(`public/dict/${dialect}.tsv`, 'utf8').trim().split('\n').map((line) => line.split('\t')[1]!.split('|')[0]!);
    const spelled = words.map((ipa) => respell(ipa)?.text ?? '');
    expect(spelled.filter((text) => text === ''
      || /^и|и[аеоуиіїєюя]|[аеоуиіїєюя]і|й[аеиіїєюя]|ь[аеуиії]|’(?![єїюя])/.test(text)
      // Always hard, so there is an apostrophe instead; and the other way round.
      || /[бпвмфґгкхжчшщр]ь|[тдсзцнл]’/.test(text))).toEqual([]);
  }, 120_000);

  it.each(['en-us', 'en-gb'] as const)('gives the apostrophe no worth in %s', (dialect) => {
    expect(Object.keys(BONUSES['cyrillic-ukrainian'][dialect]).join('')).toMatch(/^\p{L}+$/u);
  });
});
