import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { americanToBritish, arpabetToIpa } from '../../scripts/dict/en-convert.ts';
import { isPhoneme, parseIpa, stripStress } from '../../src/engine/phonemes.ts';
import { isSound, toSegments } from '../../src/engine/phonetics.ts';
import { lookUp as lookUpIn, parseDictionary, type Dictionary } from '../../src/lang/dictionary.ts';
import { RULES } from '../../src/lang/rules.ts';

const lookUp = (dict: Dictionary, word: string) => lookUpIn(dict, word, RULES.en);

const load = (id: string) =>
  parseDictionary(readFileSync(new URL(`../../public/dict/${id}.tsv`, import.meta.url), 'utf8'));
const dictionaries = { us: load('en-us'), gb: load('en-gb') };

describe.each(Object.entries(dictionaries))('%s dictionary', (_id, dict) => {
  it('contains only known phonemes', () => {
    // The same few come up again and again, and checking each time took close to the time limit.
    const all = new Set<string>();
    for (const entry of dict.values()) {
      for (const ipa of entry.split('|')) for (const p of parseIpa(ipa)) all.add(p);
    }
    expect(all.size).toBeGreaterThan(40);
    expect([...all].filter((p) => !isPhoneme(stripStress(p)) || !toSegments([p]).every((s) => isSound(s.sound)))).toEqual([]);
  });

  it('takes an entry without a pronunciation as unknown', () => {
    const own = parseDictionary('marshall\t');
    expect(lookUp(own, 'marshall')).toBeNull();
    expect(lookUp(own, "marshall's")).toBeNull();
  });

  it('builds possessives it does not list', () => {
    const own = parseDictionary('cat\tk ˈæ t\nbus\tb ˈʌ s\ndog\td ˈɔː ɡ');
    expect(lookUp(own, "cat's")).toEqual(['k ˈæ t s']);
    expect(lookUp(own, "bus's")).toEqual(['b ˈʌ s ɪ z']);
    expect(lookUp(own, "dog's")).toEqual(['d ˈɔː ɡ z']);
    expect(lookUp(own, 'cow')).toBeNull();
  });
});

it.each(Object.entries(dictionaries))('%s lists full forms before weak ones', (_id, dict) => {
  const first = (word: string) => lookUp(dict, word)![0]!;
  for (const word of ['you', 'your', 'to', 'for', 'are', 'at', 'and', 'have']) expect(first(word)).toContain('ˈ');
  expect(first('a')).toBe('ə');
  expect(first('the')).toBe('ð ə');
});

describe('conversion', () => {
  it('reads ARPAbet stress', () => {
    expect(arpabetToIpa(['W', 'AO1', 'T', 'ER0'])).toBe('w ˈɔː t ə ɹ');
    expect(arpabetToIpa(['AH0', 'B', 'AH1', 'V'])).toBe('ə b ˈʌ v');
  });

  it.each([
    ['k ˈɑː ɹ', 'k ˈɑː'],
    ['h ˈɑː t', 'h ˈɒ t'],
    ['b ˈɛ ɹ', 'b ˈɛə'],
    ['v ˈɛ ɹ i', 'v ˈɛ ɹ i'],
    ['ɡ ˈoʊ', 'ɡ ˈəʊ'],
  ])('derives British %s => %s', (us, gb) => expect(americanToBritish(us)).toBe(gb));
});
