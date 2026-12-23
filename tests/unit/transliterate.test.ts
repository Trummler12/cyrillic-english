import { describe, expect, it } from 'vitest';
import { cyrillicRussian } from '../../src/engine/packs/cyrillic-russian.ts';
import { isPhoneme } from '../../src/engine/phonemes.ts';
import { createTransliterator, matchCase } from '../../src/engine/transliterate.ts';

const respell = createTransliterator(cyrillicRussian);

describe('Russian Cyrillic', () => {
  it.each([
    ['l ˈɑː ɹ dʒ', 'лардж'],
    ['m ˈɑː d ə l', 'мадал'],
    ['f j ˈuː', 'фью'],
    ['j ˈuː', 'ю'],
    ['b ˈɛ d', 'бед'],
    ['ˈɛ n d', 'энд'],
    ['k ˈæ t s', 'кэц'],
    ['b ˈæ ŋ k', 'бэнк'],
    ['ɡ ˈɜː ɹ l', 'гёрл'],
    ['k w ˈɪ k', 'квик'],
    ['j ˈɛ s', 'ес'],
  ])('writes %s as %s', (ipa, expected) => {
    expect(respell(ipa, 2)?.text).toBe(expected);
  });

  it('leaves a word alone when one sound is beyond the tolerance', () => {
    expect(respell('b ˈæ θ', 2)).toBeNull();
    expect(respell('b ˈæ θ', 3)).toEqual({ text: 'бэс', fit: 3 });
    expect(respell('w ˈiː', 1)).toBeNull();
  });

  it('only has rules for known phonemes', () => {
    const unknown = cyrillicRussian.rules.flatMap((r) => r.from.split(' ')).filter((p) => !isPhoneme(p));
    expect(unknown).toEqual([]);
  });
});

describe('matchCase', () => {
  it.each([
    ['Large', 'лардж', 'Лардж'],
    ['LARGE', 'лардж', 'ЛАРДЖ'],
    ['large', 'лардж', 'лардж'],
    ['I', 'ай', 'Ай'],
  ])('%s', (original, text, expected) => expect(matchCase(original, text)).toBe(expected));
});
