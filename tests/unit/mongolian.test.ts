import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSample } from '../../src/engine/coverage.ts';
import { BONUSES, packFor } from '../../src/engine/packs/index.ts';
import { createRareTransliterator } from '../../src/engine/rarity.ts';
import { createSpeller, createTransliterator } from '../../src/engine/transliterate.ts';
import { DEFAULT_MATCH, DEFAULT_RARE } from '../../src/shared/config.ts';

describe('Mongolian Cyrillic', () => {
  it.each([
    ['у for a short u', 'ɡ ˈʊ d', 'гуд'],
    ['үү for a long one', 'f ˈuː d', 'фүүд'],
    ['a long vowel written twice', 's t ɹ ˈiː t', 'стриит'],
    ['but never three times', 's ˈiː ɪ ŋ', 'сиинг'],
    ['ж for the j of "jazz"', 'dʒ ˈæ z', 'жэз'],
    ['в for w', 'w ˈɪ n d oʊ', 'виндоу'],
    ['у for the end of a diphthong', 'h ˈaʊ s', 'хаус'],
    ['э for a schwa', 'b ˈɛ t ə ɹ', 'бэтэр'],
    ['нг', 'k ˈɪ ŋ', 'кинг'],
    ['е with a j at the start of a word', 'j ˈɛ s', 'ес'],
    ['иа at the end', 'ˈɪ n d i ə', 'индиа'],
    ['е for the j in "neue" too', 'n ˈɔɪ ɘ', 'ное', 'de-de'],
    ['в for a w after э or и', 'ə w ˈeɪ', 'эвэй'],
    ['the same after и', 'ˈɛ n i w ˌeɪ', 'энивэй'],
    ['өө inside a word', 'h ˈɜː ɹ', 'хөөр'],
    ['ё before a diphthong', 'j ˈoʊ', 'ёу'],
    ['ю for ü', 'm ˈʏ n ç ɘ n', 'мюнхэн', 'de-de'],
    ['a long a before a weak r', 'v ˈaː ɐ', 'ваа', 'de-de'],
  ] as [string, string, string, 'de-de'?][])('%s: %s', (_rule, ipa, expected, dialect) => {
    expect(createTransliterator(packFor('cyrillic-mongolian', dialect ?? 'en-us'))(ipa)!.text).toBe(expected);
  });

  it.each([['America', 'ə m ˈɛ ɹ ə k ə', 'эмэрэка'], ['pizza', 'p ˈiː t s ə', 'пиица']])('does not end a word on a rare ө for a schwa: %s', (_word, ipa, expected) => {
    const spell = createRareTransliterator(createSpeller(packFor('cyrillic-mongolian', 'en-us')), { bonuses: BONUSES['cyrillic-mongolian']['en-us'], strength: DEFAULT_RARE, minMatch: 82 });
    expect(spell(ipa)!.text).toBe(expected);
  });

  it.each((['en-us', 'en-gb', 'de-de'] as const).flatMap((dialect) => [[dialect, 0], [dialect, DEFAULT_RARE]] as const))('never writes a letter three times, or a j apart from its vowel, in the words of %s, with rare letters at %d', (dialect, strength) => {
    const { ipa } = parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8'));
    const spell = createRareTransliterator(createSpeller(packFor('cyrillic-mongolian', dialect)), { bonuses: BONUSES['cyrillic-mongolian'][dialect], strength, minMatch: DEFAULT_MATCH });
    expect(ipa.map((one) => spell(one)?.text ?? '').filter((text) => /(.)\1\1|^й|й[эеа]/u.test(text))).toEqual([]);
  });
});
