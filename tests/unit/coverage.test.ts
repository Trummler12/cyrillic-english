import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { evenPoint, type Layer, matchesOf, parseSample, shares, startMatch } from '../../src/engine/coverage.ts';
import { cyrillicRussian } from '../../src/engine/packs/cyrillic-russian.ts';
import { createTransliterator, spellInFirst } from '../../src/engine/transliterate.ts';
import { ENOUGH_WORDS, HIGHEST_MATCH } from '../../src/shared/config.ts';
import { greek, hiragana } from '../e2e/trial-packs.ts';

const weights = [50, 30, 20];
const a = { matches: [0.9, 0.8, 0.7], min: 80 };
const b = { matches: [0.9, 0.7, 0.9], min: 80 };

describe('shares', () => {
  it('give a word to the first script that suits it', () => {
    expect(shares(weights, [a, b])).toEqual([0.8, 0.2]);
    expect(shares(weights, [b, a])).toEqual([0.7, 0.3]);
    expect(shares(weights, [])).toEqual([]);
  });

  it('count a match right at the minimum', () => {
    expect(shares([1], [{ matches: [0.8], min: 80 }])).toEqual([1]);
  });
});

describe('the minimum match that a pair starts with', () => {
  it('is as high as possible while enough words are left', () => {
    expect(startMatch([1], [1])).toBe(HIGHEST_MATCH);
    const [[from, few], [to, many]] = [ENOUGH_WORDS.at(-2)!, ENOUGH_WORDS.at(-1)!];
    const startOf = (share: number, match: number) => startMatch([share, 100 - share], [match, 0.7]);
    expect(startOf(many, 1)).toBe(to);
    // Just enough words at one minimum are not enough above it.
    expect(startOf(few, 1)).toBe(from);
    const middle = (from + to) / 2;
    expect(startOf((few + many) / 2, 1)).toBe(middle);
    // Neither is it higher than the words reach that make up the share.
    expect(startOf((few + many) / 2, (middle - 2) / 100)).toBe(middle - 2);
  });

  it('is the lowest one where hardly any words suit the script', () => {
    expect(startMatch([1, 99], [0.95, 0.5])).toBe(ENOUGH_WORDS[0]![0]);
  });
});

describe('the point of equal shares', () => {
  const even = (own: (min: number) => number, other: (min: number) => number) => evenPoint(own, other, 70, 95);

  it('is where the difference is smallest', () => {
    expect(even((min) => (100 - min) / 100, () => 0.196)).toBe(80);
  });
  it('does not exist where one side always has more', () => {
    expect(even(() => 0.6, () => 0.5)).toBeNull();
    expect(even(() => 0.4, () => 0.5)).toBeNull();
  });
  it('does not exist where the shares jump past each other', () => {
    expect(even((min) => (min < 80 ? 0.5 : 0.3), () => 0.4)).toBeNull();
  });
  it('exists for a side that always stays slightly behind', () => {
    expect(even((min) => (100 - min) / 100, () => 0.31)).toBe(70);
  });
  it('does not exist where hardly any words are left', () => {
    expect(even((min) => (min < 80 ? 0.5 : 0.001), () => 0.002)).toBeNull();
  });
});

describe('the sample', () => {
  const read = (path: string) => readFileSync(new URL(`../../public/${path}`, import.meta.url), 'utf8');
  const sample = parseSample(read('sample/en-us.tsv'));
  const spellers = [cyrillicRussian, { ...cyrillicRussian, graphemes: greek }, { ...cyrillicRussian, graphemes: hiragana }].map(createTransliterator);
  const matches = spellers.map((speller) => matchesOf(sample, speller));
  const layers = (order: number[], minima: number[]): Layer[] => order.map((script, i) => ({ matches: matches[script]!, min: minima[i]! }));

  it('gives the measured share for Russian', () => {
    // 87 % on all 50,000 words of the list; see docs/contributing/pronunciation-data.md.
    expect(shares(sample.weights, layers([0], [85]))[0]! * 100).toBeGreaterThan(85);
    expect(shares(sample.weights, layers([0], [85]))[0]! * 100).toBeLessThan(90);
  });

  it('has an even point for both scripts wherever one of them is at its own', () => {
    let found = 0;
    for (const order of [[0, 1], [1, 0], [0, 2], [2, 0]]) {
      const known = new Map<string, number[]>();
      const at = (a: number, b: number): number[] => {
        const key = `${a}/${b}`;
        if (!known.has(key)) known.set(key, shares(sample.weights, layers(order, [a, b])));
        return known.get(key)!;
      };
      for (let other = 70; other <= 95; other++) {
        for (const own of [0, 1]) {
          const sharesAt = (mine: number, theirs: number): number[] => (own === 0 ? at(mine, theirs) : at(theirs, mine));
          const even = evenPoint((min) => sharesAt(min, other)[own]!, (min) => sharesAt(min, other)[1 - own]!, 70, 95);
          if (even === null) continue;
          found++;
          expect(evenPoint((min) => sharesAt(even, min)[1 - own]!, (min) => sharesAt(even, min)[own]!, 70, 95), `${order}, ${own}, ${other}`).not.toBeNull();
        }
      }
    }
    expect(found).toBeGreaterThan(50);
  });

  it('agrees with how a page is respelled', () => {
    const ids = ['ru', 'el', 'ja'];
    const minima = [90, 80, 75];
    const spell = spellInFirst(ids.map((id, i) => ({ id, transliterate: spellers[i]!, minMatch: minima[i]! })));
    const counted = ids.map(() => 0);
    sample.ipa.forEach((ipa, i) => {
      const script = ids.indexOf(spell(ipa)?.script ?? '');
      if (script >= 0) counted[script]! += sample.weights[i]!;
    });
    const total = sample.weights.reduce((sum, weight) => sum + weight, 0);
    shares(sample.weights, layers([0, 1, 2], minima)).forEach((share, i) => expect(share).toBeCloseTo(counted[i]! / total, 10));
    expect(counted.every((count) => count > 0)).toBe(true);
  });

  it('never gives a script more words when its minimum rises', () => {
    for (const other of [75, 85]) {
      let last = Infinity;
      for (let min = 70; min <= 95; min++) {
        const [first, second] = shares(sample.weights, layers([0, 1], [min, other]));
        expect(first! - second!).toBeLessThanOrEqual(last);
        last = first! - second!;
      }
    }
  });
});
