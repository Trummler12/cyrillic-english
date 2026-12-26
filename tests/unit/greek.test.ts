import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSample } from '../../src/engine/coverage.ts';
import { greekModern } from '../../src/engine/packs/greek-modern.ts';
import { BONUSES } from '../../src/engine/packs/index.ts';
import { isSound } from '../../src/engine/phonetics.ts';
import { bonusesFor } from '../../src/engine/rarity.ts';
import { createTransliterator, matchCase } from '../../src/engine/transliterate.ts';
import { DEFAULT_MATCH } from '../../src/shared/config.ts';

const respell = createTransliterator(greekModern);

describe('Greek', () => {
  it.each([
    ['th has letters', 'ð ˈɪ s', 'δις'],
    ['th has letters', 'θ ˈɪ ŋ k', 'θινκ'],
    ['two letters for one sound', 'ɡ ˈʊ d', 'γκουντ'],
    ['two letters for one sound', 'b ˈɜː ɹ d', 'μπερντ'],
    ['nd and nt end alike', 'w ˈɑː n t', 'ουάντ'],
    ['one letter for two sounds', 'b ˈɑː k s', 'μπαξ'],
    ['σ at the end', 'k ˈæ t s', 'κετς'],
    ['σ before μ', 's m ˈɔː l', 'σμωλ'],
    ['j before a vowel', 'j ˈuː', 'γιου'],
    ['j before ε', 'j ˈɛ s', 'γες'],
    ['j after a consonant', 'f j ˈuː', 'φιου'],
    ['long and short i', 's ˈiː ɪ ŋ', 'σήινγκ'],
  ])('%s: %s', (_rule, ipa, expected) => expect(respell(ipa)!.text).toBe(expected));

  it.each([
    ['on the main stress', 'b ɪ f ˈɔː ɹ', 'μπιφώρ'],
    ['on the second letter of ου', 'm ˈuː v ɪ ŋ', 'μούβινγκ'],
    ['on a diphthong, which has two vowels in Greek', 'm ˈaɪ', 'μάι'],
    ['not in a word with one vowel', 'ð ˈæ t', 'δετ'],
    ['with dots where αι would be read as one', 'aɪ d ˈɛ n t ə f ˌaɪ', 'αϊντέντεφαϊ'],
    ['together with the dots', 'n aɪ ˈiː v', 'ναϊήβ'],
  ])('has a mark %s', (_rule, ipa, expected) => expect(respell(ipa)!.text).toBe(expected.normalize('NFC')));

  it('keeps the mark in front and drops it in capitals', () => {
    expect(matchCase('Under', 'άντερ')).toBe('Άντερ');
    expect(matchCase('UNDER', 'άντερ')).toBe('ΑΝΤΕΡ');
    expect(matchCase('CATS', 'κετς')).toBe('ΚΕΤΣ');
  });

  it('only uses known sounds', () => {
    expect(greekModern.graphemes.flatMap((g) => g.sounds.split(' ')).filter((s) => !isSound(s))).toEqual([]);
  });
});

describe.each(['en-us', 'en-gb'] as const)('Greek for %s', (dialect) => {
  const sample = parseSample(readFileSync(`public/sample/${dialect}.tsv`, 'utf8'));

  it('never writes letters next to each other that would be read as another sound', () => {
    const texts = sample.ipa.map((ipa) => respell(ipa)!.text.normalize('NFD').replaceAll('\u0301', ''));
    // Without a mark on the first letter, these are read as e, i, av and ev.
    const plain = sample.ipa.map((ipa) => respell(ipa)!.text);
    expect(plain.filter((text) => /[αεο]ι|[αε]υ/.test(text))).toEqual([]);
    // "μπσ" is a b with an s, and "γκσ" a g with one.
    expect(texts.filter((text) => /σ$|ς.|νντ|μμπ|(?<!γ)κσ|(?<!μ)πσ/.test(text))).toEqual([]);
  });

  // If this fails, `npm run build:rarity` is due.
  it('has no letters to swap', () => {
    expect(BONUSES[`${dialect}/greek-modern`]).toEqual(bonusesFor(sample, greekModern, DEFAULT_MATCH));
    expect(BONUSES[`${dialect}/greek-modern`]).toEqual({});
  }, 20_000);
});
