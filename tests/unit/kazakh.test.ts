import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSample } from '../../src/engine/coverage.ts';
import { BONUSES, packFor } from '../../src/engine/packs/index.ts';
import { createRareTransliterator } from '../../src/engine/rarity.ts';
import { createSpeller, createTransliterator } from '../../src/engine/transliterate.ts';
import { DEFAULT_MATCH, DEFAULT_RARE } from '../../src/shared/config.ts';

describe('Kazakh Cyrillic', () => {
  it.each([
    ['ә and ң', 'b ˈæ ŋ k', 'бәңк'],
    ['і for a short i', 'k ˈɪ ŋ', 'кің'],
    ['ұ for a short u', 'ɡ ˈʊ d', 'гұд'],
    ['һ for h', 'h ˈaʊ s', 'һаус'],
    ['ы for a schwa', 'ˈæ p ə l', 'әпыл'],
    ['also at the end', 'ð ə', 'зы'],
    ['у for w', 'w ˈiː k ˌɛ n d', 'уикенд'],
    ['э at the start of a word', 'ˈɛ n i w ˌeɪ', 'эниуэй'],
    ['е after и, which leads to it', 'k ɹ i ˈeɪ t', 'криейт'],
    ['ия at the end', 'ˈɪ n d i ə', 'індия'],
    ['ю after a consonant', 'm j ˈuː z ɪ k', 'мюзік'],
    ['е with a j at the start of a word', 'j ˈɛ s', 'ес'],
    ['the same in German', 'j ˈeː m a n t', 'емант', 'de-de'],
    ['ю for the short u too', 's ɪ k j ˈʊ ɹ ɪ t i', 'сікюріти'],
    ['but not in German', 'ʃ t ˈuː d i ʊ m', 'штудиұм', 'de-de'],
    ['ия after the short i of British English', 'ˈɪ n d ɪ ə', 'індия', 'en-gb'],
    ['but not in a diphthong', 'h ˈɪ ə', 'һіы', 'en-gb'],
    ['ү for ü', 'm ˈʏ n ç ɘ n', 'мүнхен', 'de-de'],
    ['ио in German', 'm ɪ l j ˈoː n', 'мілион', 'de-de'],
  ] as [string, string, string, ('en-gb' | 'de-de')?][])('%s: %s', (_rule, ipa, expected, dialect) => {
    expect(createTransliterator(packFor('cyrillic-kazakh', dialect ?? 'en-us'))(ipa)!.text).toBe(expected);
  });

  it.each((['en-us', 'en-gb', 'de-de'] as const).flatMap((dialect) => [[dialect, 0], [dialect, DEFAULT_RARE]] as const))('never begins a word of %s with ң, or writes two letters for ю, я or е, with rare letters at %d', (dialect, strength) => {
    const { ipa } = parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8'));
    const spell = createRareTransliterator(createSpeller(packFor('cyrillic-kazakh', dialect)), { bonuses: BONUSES['cyrillic-kazakh'][dialect], strength, minMatch: DEFAULT_MATCH });
    expect(ipa.map((one) => spell(one)?.text ?? '').filter((text) => /^ң|йа|йэ|йе|[ьъщ]/u.test(text))).toEqual([]);
  });
});
