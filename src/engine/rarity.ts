import type { Sample } from './coverage.ts';
import type { ScriptPack } from './script-pack.ts';
import { createRareTransliterator, createSpeller, type Worth } from './transliterate.ts';

/** Shares settle long before this. */
const ROUNDS = 60;
/** How far the shares move towards the latest count, so that they do not swing back and forth. */
const PACE = 0.2;
/** The least share a letter is taken to have. With less, щ would be worth so much that it replaces ш before every vowel. */
const LEAST = 5e-4;
/** The strength, from 0 to 1, at which the shares are balanced. */
const BALANCED = 0.55;
/**
 * What a bonus of 1 is worth at full strength, as a squared distance between sounds. With more, щ
 * replaces ш before every vowel; the usual spelling of a sound should only give way in some places.
 */
const FULL = 0.0072;

/** What letters are worth in a search, at a strength from 0 to 1. */
export const worthOf = (bonuses: Readonly<Record<string, number>>, strength: number): Worth =>
  Object.fromEntries(Object.entries(bonuses).map(([letter, bonus]) => [letter, strength * FULL * bonus]));

/**
 * Works out a bonus for each letter of a script for being rare in a language. A letter with the
 * average share or more gets none. Swapping makes rare letters more frequent, so shares and
 * bonuses are adjusted to each other until they settle: otherwise nearly every ш would become щ,
 * and ш would be the rare one.
 */
export function bonusesFor(sample: Sample, pack: ScriptPack, minMatch: number): Record<string, number> {
  const speller = createSpeller(pack);
  const closest = speller();
  const letters = [...new Set(pack.graphemes.flatMap(({ text }) => [...text]))].sort();
  const words = sample.ipa.flatMap((ipa, i) => ((closest(ipa)?.match ?? 0) >= minMatch / 100 ? [{ ipa, weight: sample.weights[i]! }] : []));
  let bonuses: Record<string, number> = {};
  let shares = new Map<string, number>();

  for (let round = 0; round < ROUNDS; round++) {
    const counts = new Map(letters.map((letter) => [letter, 0]));
    let total = 0;
    const respell = createRareTransliterator(speller, { worth: worthOf(bonuses, BALANCED), minMatch });
    for (const { ipa, weight } of words) {
      for (const letter of respell(ipa)!.text) {
        counts.set(letter, counts.get(letter)! + weight);
        total += weight;
      }
    }
    const pace = round === 0 ? 1 : PACE;
    shares = new Map(letters.map((letter) => [letter, (1 - pace) * (shares.get(letter) ?? 0) + (pace * counts.get(letter)!) / total]));
    bonuses = Object.fromEntries(letters.map((letter) => (
      [letter, Math.max(0, Math.log(1 / letters.length / Math.max(shares.get(letter)!, LEAST)))])));
  }
  return Object.fromEntries(letters.map((letter) => [letter, Number(bonuses[letter]!.toFixed(2))]).filter(([, value]) => value !== 0));
}
