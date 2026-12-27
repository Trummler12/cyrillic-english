import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSample } from '../../src/engine/coverage.ts';
import { BONUSES } from '../../src/engine/packs/index.ts';
import { kanaHiragana, kanaKatakana } from '../../src/engine/packs/kana.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';

const katakana = createTransliterator(kanaKatakana);
const hiragana = createTransliterator(kanaHiragana);

describe('Kana', () => {
  it.each([
    ['ー for a long vowel', 'tʃ ˈiː z', 'チーズ'],
    ['ッ at the end after a short vowel', 'k ˈʌ p', 'カップ'],
    ['ッ at the end after a short vowel', 'b ˈʊ k s', 'ブックス'],
    ['no ッ after a long one', 'ʃ ˈiː p', 'シープ'],
    ['no ッ after a diphthong', 'm ˈeɪ k', 'メイク'],
    ['no ッ within a word', 'k ˈæ p t ə n', 'キャプタン'],
    ['no ッ for s', 'b ˈʌ s', 'バス'],
    ['ン for n', 'd ˈaʊ n', 'ダウン'],
    ['ン before p', 'l ˈæ m p', 'ランプ'],
    ['ン before k', 'b ˈæ ŋ k', 'バンク'],
    ['ング at the end', 'k ˈɪ ŋ', 'キング'],
    ['a dropped r', 'k ˈɑː ɹ', 'カー'],
    ['a dropped r', 'w ˈɜː ɹ k', 'ワーク'],
    ['ー for er', 'w ˈɔː t ə ɹ', 'ウォーター'],
    ['ア for an r after i', 'n ˈɪ ɹ', 'ニア'],
    ['an r before a vowel', 'v ˈɛ ɹ i', 'ヴェリ'],
    ['a small ュ', 'f j ˈuː', 'フュー'],
    ['フ for h before u', 'h ˈuː', 'フー'],
    ['イ for ji', 'j ˈiː s t', 'イースト'],
    ['スィ, not スイ or シ', 's ˈiː', 'スィー'],
    ['キャ for ka in "cat"', 'k ˈæ t', 'キャット'],
    ['ア for the a of "man"', 'm ˈæ n', 'マン'],
    ['a w that stays after a consonant', 'ˈɔː l w eɪ z', 'オールウェイズ'],
    ['a w that stays after a consonant', 's ˈʌ m w ʌ n', 'サムワン'],
    ['a w that stays after a dropped r', 'f ˈɔː ɹ w ə ɹ d', 'フォーワード'],
    ['ス for s before w', 's w ˈiː t', 'スイート'],
    ['ング before a vowel', 's ˈɪ ŋ ə ɹ', 'スィンガー'],
    ['no ッ before ズ after a diphthong', 's ˈaɪ d z', 'サイズ'],
    ['ズ for ds', 'f ɹ ˈɛ n d z', 'フレンズ'],
    ['ッズ for ds after a short vowel', 'k ˈɪ d z', 'キッズ'],
    ['イヤ after a diphthong', 'f ˈaɪ ə ɹ', 'ファイヤー'],
    ['イヤ after a diphthong', 'p l ˈeɪ ə ɹ', 'プレイヤー'],
  ])('%s: %s', (_rule, ipa, expected) => expect(katakana(ipa)!.text).toBe(expected));

  it('writes the same in hiragana', () => {
    expect(hiragana('w ˈɔː t ə ɹ')!.text).toBe('うぉーたー');
    expect(hiragana('v ˈɛ ɹ i')!.text).toBe('ゔぇり');
  });

  it.each(['en-us', 'en-gb'] as const)('follows the rules of spelling in the words of %s', (dialect) => {
    const sample = parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8'));
    const spelled = sample.ipa.map((ipa) => katakana(ipa)?.text ?? '');
    expect(spelled.filter((text) => !/^[ァ-ヴー]+$/.test(text) || /^[ーンッァィゥェォャュョ]|ーー|ッ[ーンアイウエオ]|ッ$|ンー/.test(text))).toEqual([]);
  }, 30_000);

  it.each(['en-us', 'en-gb'] as const)('has no letters to swap in %s, as each is another syllable', (dialect) => {
    expect(BONUSES['kana-katakana'][dialect]).toEqual({});
    expect(BONUSES['kana-hiragana'][dialect]).toEqual({});
  });
});
