import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSample } from '../../src/engine/coverage.ts';
import { packFor } from '../../src/engine/packs/index.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';

const [american, british, german] = (['en-us', 'en-gb', 'de-de'] as const).map((dialect) => createTransliterator(packFor('hangul-korean', dialect)));

describe('Hangul', () => {
  it.each([
    ['a stop after a short vowel', 'k ˈæ t', '캣'],
    ['a stop after a short vowel', 'b ˈʊ k', '북'],
    ['a stop after the short vowel of "hot"', 'h ˈɑː t', '핫'],
    ['ㅡ after a diphthong', 'k ˈeɪ p', '케이프'],
    ['ㅡ after a long vowel', 'ɹ ˈuː t', '루트'],
    ['ㅡ between consonants', 's t ˈæ m p', '스탬프'],
    ['ㅡ between consonants', 'd ˈɛ s k', '데스크'],
    ['ㅡ before m, as a stop would become a nasal', 'tʃ ˈɪ p m ʌ ŋ k', '치프멍크'],
    ['ㅡ after voiced sounds', 'z ˈɪ ɡ z æ ɡ', '지그재그'],
    ['ㅈ for z', 'dʒ ˈæ z', '재즈'],
    ['ㅍ for f', 'ɡ ɹ ˈæ f', '그래프'],
    ['ㅅ for th', 'θ ɹ ˈɪ l', '스릴'],
    ['시 at the end', 'f l ˈæ ʃ', '플래시'],
    ['슈 before a consonant', 'ʃ ɹ ˈʌ b', '슈러브'],
    ['ㅅ with another vowel for sh', 'ʃ ˈɑː ɹ k', '샤크'],
    ['ㅅ with another vowel for sh', 'ʃ ˈɑː p ɪ ŋ', '샤핑'],
    ['시 for "see"', 's ˈɪ t i', '시티'],
    ['치 at the end', 's w ˈɪ tʃ', '스위치'],
    ['츠 for ts', 'k ˈæ t s', '캐츠'],
    ['즈 for ds', 'h ˈæ n d z', '핸즈'],
    ['ㅇ before a vowel', 'h ˈæ ŋ ɪ ŋ', '행잉'],
    ['two ㄹ for l', 's l ˈaɪ d', '슬라이드'],
    ['one ㄹ for l after a consonant', 'h ˈɛ n l i', '헨리'],
    ['름', 'f ˈɪ l m', '필름'],
    ['을 for the l of "apple"', 'ˈæ p ə l', '애플'],
    ['no ㅜ for the end of "boat"', 'b ˈoʊ t', '보트'],
    ['워 after a diphthong', 't ˈaʊ ə ɹ', '타워'],
    ['이어 after a diphthong', 'f ˈaɪ ə ɹ', '파이어'],
    ['one syllable for kw', 'k w ˈɔː ɹ t ə ɹ', '쿼터'],
    ['two syllables for tw', 't w ˈɪ s t', '트위스트'],
    ['웨 after ㄹ', 'ˈɔː l w eɪ z', '올웨이즈'],
    ['a dropped r', 'k ˈɔː ɹ n', '콘'],
    ['어 for an r after a close vowel', 'n ˈɪ ɹ', '니어'],
    ['리언', 'm ˈɪ l j ə n', '밀리언'],
    ['ㅛ and others after j', 'j ˈɛ l oʊ', '옐로'],
    ['널, but 플 and 들', 's ˈɪ ɡ n ə l', '시그널'],
    ['셜', 's p ˈɛ ʃ ə l', '스페셜'],
    ['즐', 'p ˈʌ z ə l', '퍼즐'],
    ['no ㅊ for t and s of two syllables', 'aʊ t s ˈaɪ d', '아우트사이드'],
    ['two vowels', 's ˈiː ɪ ŋ', '시잉'],
    ['퓰', 'p ˈɑː p j ə l ə ɹ', '파퓰러'],
    ['ㅡ before w', 'n ˈɛ t w ɜː ɹ k', '네트워크'],
  ])('%s: %s', (_rule, ipa, expected) => expect(american!(ipa)!.text).toBe(expected));

  it('keeps "part" and "hot" apart in British, where only one is long', () => {
    expect(british!('p ˈɑː t')!.text).toBe('파트');
    expect(british!('h ˈɒ t')!.text).toBe('홋');
  });

  it.each([
    ['ㅚ for ö', 'k ˈœ l n', '쾰른'],
    ['르 for the r of German', 'ˈa ʁ m', '아름'],
    ['ㅊ for the z of German', 'ts ˈaɪ t', '차이트'],
    ['ㅊ for the z of German', 'b ɘ n ˈʊ ts ʊ ŋ', '베누충'],
    ['no ㅛ after ㅊ', 'n a ts j ˈoː n', '나치온'],
    ['ㅡ after a long a', 'ʁ ˈaː t', '라트'],
    ['흐 for ch', 'b ˈa x', '바흐'],
    ['ㅡ at the end', 'ʃ t ˈa t', '슈타트'],
    ['ㅡ at the end', 'ɡ ɘ h ˈøː ɐ t', '게회어트'],
    ['슈 at the end', 'm ˈɛ n ʃ', '멘슈'],
    ['ㅣ before a vowel', 'i d j ˈoː t', '이디오트'],
    ['우에', 'f ʁ ˈaʊ ɘ n', '프라우엔'],
  ])('%s: %s', (_rule, ipa, expected) => expect(german!(ipa)!.text).toBe(expected));

  it.each(['en-us', 'en-gb', 'de-de'] as const)('puts the letters of all words of %s together to syllables that can follow each other', (dialect) => {
    const sample = parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8'));
    const spell = createTransliterator(packFor('hangul-korean', dialect));
    const spelled = sample.ipa.map((ipa) => spell(ipa)?.text ?? '');
    expect(spelled.filter((text) => !/^[가-힣]+$/.test(text))).toEqual([]);
    // After ㅈ and ㅊ, loanwords have neither ㅑ nor its like.
    expect(spelled.filter((text) => /[\u110c\u110e][\u1163\u1164\u1167\u1168\u116d\u1172]/.test(text.normalize('NFD')))).toEqual([]);
    // ㄱ, ㅅ and ㅂ would be read as nasals before ㄴ, ㅁ and ㄹ.
    expect(spelled.filter((text) => /[\u11a8\u11ba\u11b8][\u1102\u1106\u1105]/.test(text.normalize('NFD')))).toEqual([]);
  });
});
