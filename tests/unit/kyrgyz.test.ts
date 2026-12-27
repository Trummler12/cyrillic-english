import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSample } from '../../src/engine/coverage.ts';
import { BONUSES, packFor } from '../../src/engine/packs/index.ts';
import { createRareTransliterator } from '../../src/engine/rarity.ts';
import { createSpeller, createTransliterator } from '../../src/engine/transliterate.ts';
import { DEFAULT_MATCH, DEFAULT_RARE } from '../../src/shared/config.ts';

describe('Kyrgyz Cyrillic', () => {
  it.each([
    ['ң', 'k ˈɪ ŋ', 'киң'],
    ['a long vowel written twice', 'f ˈuː d', 'фууд'],
    ['but not a short one', 'ɡ ˈʊ d', 'гуд'],
    ['and never three times', 's ˈiː ɪ ŋ', 'сииң'],
    ['ж for the j of "jazz"', 'dʒ ˈæ z', 'жез'],
    ['ы for a schwa', 'ˈæ p ə l', 'эпыл'],
    ['also at the end', 'ð ə', 'зы'],
    ['у for w', 'w ˈiː k ˌɛ n d', 'уиикенд'],
    ['but в before another у', 'w ˈʊ d', 'вуд'],
    ['е after и, which leads to it', 'k ɹ i ˈeɪ t', 'криейт'],
    ['ия at the end', 'ˈɪ n d i ə', 'индия'],
    ['ю for the short u too', 's ɪ k j ˈʊ ɹ ɪ t i', 'сикюрити'],
    ['е with a j at the start of a word', 'j ˈɛ s', 'ес'],
    ['the same where the i is stressed', 'aɪ d ˈiː ə', 'айдия'],
    ['but not in a diphthong', 'h ˈɪ ə', 'хиы', 'en-gb'],
    ['ё before a diphthong', 'j ˈoʊ', 'ёу'],
    ['ия in German', 'v ˈiː ɐ', 'вия', 'de-de'],
    ['ю for a j before ü', 'j ˈʏ ŋ ɐ', 'юңа', 'de-de'],
    ['ү for ü', 'm ˈʏ n ç ɘ n', 'мүнхен', 'de-de'],
    ['өө for a long ö', 'ʃ ˈøː n', 'шөөн', 'de-de'],
    ['е for the j in "neue" too', 'n ˈɔɪ ɘ', 'ное', 'de-de'],
  ] as [string, string, string, ('en-gb' | 'de-de')?][])('%s: %s', (_rule, ipa, expected, dialect) => {
    expect(createTransliterator(packFor('cyrillic-kyrgyz', dialect ?? 'en-us'))(ipa)!.text).toBe(expected);
  });

  it.each((['en-us', 'en-gb', 'de-de'] as const).flatMap((dialect) => [[dialect, 0], [dialect, DEFAULT_RARE]] as const))('never writes a letter three times, begins with ң, or splits е, ю or я in the words of %s, with rare letters at %d', (dialect, strength) => {
    const { ipa } = parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8'));
    const spell = createRareTransliterator(createSpeller(packFor('cyrillic-kyrgyz', dialect)), { bonuses: BONUSES['cyrillic-kyrgyz'][dialect], strength, minMatch: DEFAULT_MATCH });
    expect(ipa.map((one) => spell(one)?.text ?? '').filter((text) => /(.)\1\1|^ң|й[эеаю]|иэ/u.test(text) || (dialect === 'de-de' && text.includes('йы')))).toEqual([]);
  });
});
