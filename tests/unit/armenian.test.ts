import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSample } from '../../src/engine/coverage.ts';
import { packFor } from '../../src/engine/packs/index.ts';
import { createTransliterator, matchCase } from '../../src/engine/transliterate.ts';

describe('Armenian', () => {
  it.each([
    ['ը for a schwa', 'k ə m p j ˈuː t ə ɹ', 'քըմփյութըր'],
    ['է at the start', 'ˈɛ n d', 'էնդ'],
    ['ե after a consonant', 't ˈɛ n', 'թեն'],
    ['ե for "ye" at the start', 'j ˈɛ s', 'ես'],
    ['ե after ու', 'w ˈɛ s t', 'ուեսթ'],
    ['է after another vowel', 'k ə ˈɛ n', 'քըէն'],
    ['օ at the start', 'ˈɔ f ɪ s', 'օֆիս'],
    ['ո after յ', 'j ˈɔː ɹ k', 'յորք'],
    ['ռ at the start, ր elsewhere', 'ɹ ˈɛ ɹ', 'ռեր'],
    ['ու for w', 'w ˈiː k ˌɛ n d', 'ուիքենդ'],
    ['վ for w before ու', 'w ˈʊ d', 'վուդ'],
    ['չ', 'tʃ ˈɪ p s', 'չիփս'],
    ['յու for ü', 'm ˈʏ n ç ɘ n', 'մյունխեն'],
    ['p and t with a breath in English', 'p ˈɪ t', 'փիթ'],
    ['and without one in German', 'ʃ t ˈʊ t ɡ a ʁ t', 'շտուտգարտ', 'de-de'],
    ['but with one before ü', 't ˈyː ɐ', 'թյուա', 'de-de'],
    ['ռ before ն', 'k ˌæ l ə f ˈɔː ɹ n j ə', 'քելըֆոռնյը'],
    ['իո in German', 'm ɪ l j ˈoː n', 'միլիոն', 'de-de'],
    ['իա in German', 'j ˈuː l j a', 'յուլիա', 'de-de'],
    ['յ in English', 'f j ˈɔː ɹ d', 'ֆյորդ'],
    ['յո for ö', 'k ˈœ l n', 'քյոլն'],
  ] as [string, string, string, 'de-de'?][])('%s: %s', (_rule, ipa, expected, language) => {
    const dialect = language ?? (/[ɘœ]/.test(ipa) ? 'de-de' : 'en-us');
    expect(createTransliterator(packFor('armenian-eastern', dialect))(ipa)!.text).toBe(expected);
  });

  it('has capitals, of which ու gets one', () => {
    expect(matchCase('Weekend', 'ուիքենդ')).toBe('Ուիքենդ');
  });

  it.each(['en-us', 'en-gb', 'de-de'] as const)('follows the rules of spelling in the words of %s', (dialect) => {
    const { ipa } = parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8'));
    const spell = createTransliterator(packFor('armenian-eastern', dialect));
    expect(ipa.map((one) => spell(one)?.text ?? '').filter((text) => !/^[ա-ֆ]+$/.test(text) || /^ո(?!ւ)|^ր|.օ|ուու|յյ|[աեըէ]ե|(?<!ո)ւ/.test(text))).toEqual([]);
  });
});
