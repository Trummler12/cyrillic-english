import type { Sample } from './coverage.ts';
import type { ScriptPack } from './script-pack.ts';
import { createSpeller, type Transliteration } from './transliterate.ts';

/** Shares settle long before this. */
const ROUNDS = 60;
/** How far the shares move towards the latest count, so that they do not swing back and forth. */
const PACE = 0.2;
/** Stands in for the share of letters that never come up, whose bonus would be endless. */
const LEAST = 1e-4;

/**
 * Works out what each letter of a script is worth for being rare in a language, in percentage
 * points of the match. A letter with the average share or more is worth nothing. Swapping makes
 * rare letters more frequent, so shares and bonuses are adjusted to each other until they settle:
 * otherwise nearly every ш would become щ, and ш would be the rare one.
 */
export function bonusesFor(sample: Sample, pack: ScriptPack, minMatch: number): Record<string, number> {
  const near = createSpeller(pack, 1);
  const words = sample.ipa.flatMap((ipa, i) => {
    const spellings = near(ipa).filter(({ match }) => match >= minMatch / 100);
    return spellings.length === 0 ? [] : [{ spellings, weight: sample.weights[i]! }];
  });
  const letters = [...new Set(pack.graphemes.flatMap(({ text }) => [...text]))].sort();
  let shares = new Map<string, number>();
  const bonus = (letter: string): number =>
    shares.size === 0 ? 0 : Math.max(0, Math.log(1 / letters.length / Math.max(shares.get(letter)!, LEAST)));
  const worth = ({ text, match }: Transliteration): number => 100 * match + [...text].reduce((sum, letter) => sum + bonus(letter), 0);

  for (let round = 0; round < ROUNDS; round++) {
    const counts = new Map(letters.map((letter) => [letter, 0]));
    let total = 0;
    for (const { spellings, weight } of words) {
      const values = spellings.map(worth);
      for (const letter of spellings[values.indexOf(Math.max(...values))]!.text) {
        counts.set(letter, counts.get(letter)! + weight);
        total += weight;
      }
    }
    const pace = round === 0 ? 1 : PACE;
    shares = new Map(letters.map((letter) => [letter, (1 - pace) * (shares.get(letter) ?? 0) + (pace * counts.get(letter)!) / total]));
  }
  return Object.fromEntries(letters.map((letter) => [letter, Number(bonus(letter).toFixed(2))]).filter(([, value]) => value !== 0));
}
