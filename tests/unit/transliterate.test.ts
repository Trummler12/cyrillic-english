import { describe, expect, it } from 'vitest';
import { cyrillicRussian } from '../../src/engine/packs/cyrillic-russian.ts';
import { distance, toSegments } from '../../src/engine/phonetics.ts';
import { createTransliterator, matchCase } from '../../src/engine/transliterate.ts';
import { defaultMatchOf } from '../../src/shared/catalog.ts';
import { packFor } from '../../src/engine/packs/index.ts';

const respell = createTransliterator(cyrillicRussian);
const GOOD_MATCH = 0.8;
/** What the script starts with for English. Below, a word stays as it is. */
const START = defaultMatchOf('en-us', 'cyrillic-russian') / 100;

describe('Russian Cyrillic', () => {
  it.each([
    ['l ˈɑː ɹ dʒ', 'лардж'],
    ['m ˈɑː d ə l', 'мадал'],
    ['f j ˈuː', 'фью'],
    ['j ˈuː', 'ю'],
    ['b ˈɛ d', 'бед'],
    ['k ˈæ t s', 'кетс'],
    ['t ˈiː tʃ ə ɹ', 'тичар'],
    ['s ˈɪ ŋ', 'синг'],
    ['ɡ ˈɜː ɹ l', 'гёрл'],
    ['j ˈɛ s', 'ес'],
  ])('writes %s as %s', (ipa, expected) => {
    const result = respell(ipa);
    expect(result?.text).toBe(expected);
    expect(result?.match).toBeGreaterThanOrEqual(GOOD_MATCH);
  });

  it.each([
    ['ɡ ˈəʊ', 'гоу'],
    ['n ˈəʊ', 'ноу'],
    ['ˈəʊ v ə', 'оува'],
  ])('does not soften the consonant in British %s', (ipa, expected) => expect(respell(ipa)!.text).toBe(expected));

  it.each([
    ['ʃ ˈiː', 'ши', 0.92],
    ['ʃ ˈɪ p', 'шип', 0.87],
    ['ʃ ˈeɪ m', 'шейм', 0.98],
    ['dʒ ˈeɪ m z', 'джеймз', 0.95],
    ['dʒ ˈæ k', 'джек', 0.92],
    ['tʃ ˈɛ k', 'чек', 0.92],
    ['v ˈæ l j uː', 'велью', 0.95],
  ])('knows which consonants stay hard or soft in %s', (ipa, expected, least) => {
    expect(respell(ipa)!.text).toBe(expected);
    expect(respell(ipa)!.match).toBeGreaterThanOrEqual(least);
  });

  it.each([
    ['f ˈaɪ ə ɹ', 'фаяр'],
    ['s ˈaɪ ə n s', 'саянс'],
    ['k ɹ i ˈeɪ t', 'криейт'],
    ['ɪ dʒ ˈiː ə n', 'иджиан'],
  ])('joins the end of a diphthong with an unstressed vowel, but keeps a stressed one apart in %s', (ipa, expected) => {
    expect(respell(ipa)!.text).toBe(expected);
  });

  it('starts a word with э where ё would add a j', () => expect(respell('ˈɜː ɹ l i')!.text).toBe('эрли'));

  it.each(['ð ə', 'ð ˈɪ s', 'w ˈɪ ð', 'θ ˈɪ ŋ k'])('rates %s as no good match, as its letters for th are only the usual ones', (ipa) => {
    expect(respell(ipa)!.match).toBeLessThan(START);
  });

  it('rates a missing sound worse in a short word than in a long one', () => {
    expect(respell('ð ə')!.match).toBeLessThan(respell('s ˈʌ m θ ɪ ŋ')!.match);
  });
});

describe('distance', () => {
  it.each([
    ['ɹ', 'r', 'l'],
    ['h', 'x', 'k'],
    ['ʃ', 'ʂ', 's'],
    ['æ', 'ɛ', 'o'],
    ['w', 'u', 'i'],
    ['p', 'b', 'm'],
  ])('%s is closer to %s than to %s', (sound, near, far) => {
    expect(distance(sound, near)).toBeLessThan(distance(sound, far));
  });

  it('is symmetric', () => expect(distance('θ', 's')).toBe(distance('s', 'θ')));

  it('splits diphthongs and affricates', () => {
    expect(toSegments(['ˈaɪ', 'tʃ']).map((s) => s.sound)).toEqual(['a', 'j', 't͡', 'ʃ']);
  });
});

describe('matchCase', () => {
  it.each([
    ['Large', 'лардж', 'Лардж'],
    ['LARGE', 'лардж', 'ЛАРДЖ'],
    ['large', 'лардж', 'лардж'],
    ['I', 'ай', 'Ай'],
    ['Überblick', 'юбаблик', 'Юбаблик'],
    ['Tea', 'ტი', 'ტი'],
    ['TEA', 'ტი', 'ტი'],
  ])('%s', (original, text, expected) => expect(matchCase(original, text)).toBe(expected));

  it.each([['It', 'it', 'İt'], ['CITY', 'siti', 'SİTİ'], ['Under', 'ındır', 'Indır']])('%s in Turkish', (original, text, expected) => expect(matchCase(original, text, 'tr-Latn')).toBe(expected));
});

it('tells the short o of British from an a in Russian', () => {
  const spell = createTransliterator(packFor('cyrillic-russian', 'en-gb'));
  expect(['n ˈɒ t', 'f ɹ ˈɒ m', 'dʒ ˈɒ b'].map((ipa) => spell(ipa)!.text)).toEqual(['нот', 'фром', 'джоб']);
});
