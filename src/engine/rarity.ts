import { RARE_STEP } from '../shared/config.ts';
import type { Sample } from './coverage.ts';
import { parseIpa } from './phonemes.ts';
import { toSegments } from './phonetics.ts';
import type { ScriptPack } from './script-pack.ts';
import { cached, createSpeller, EXACT, type Speller, type Transliteration, type Transliterator, type Worth } from './transliterate.ts';

/** Shares settle long before this. */
const ROUNDS = 60;
/** By then they are within a hundredth, which is enough to see whether enough words would change at all. */
const ROUNDS_TO_JUDGE = 20;
/** The share of words that has to change at full strength. With fewer, a slider that does nothing on most pages would only confuse. */
const WORTH_A_SLIDER = 0.001;
/** Where a swap comes in just at the balance, it comes and goes. The mean of this many rounds does not depend on which one is the last. */
const ROUNDS_TO_AVERAGE = 20;
/** How far the shares move towards the latest count, so that they do not swing back and forth. */
const PACE = 0.2;
/** The least share a letter is taken to have. With less, щ would be worth so much that it replaces ш before every vowel. */
const LEAST = 5e-4;
/**
 * Letters are rated by the words from this minimum match on, in percent, even where a pair starts higher.
 * With fewer words, letters that are common in the rest seem rare: "show" would become "щёу".
 */
export const RATED_FROM = 85;
/** The strength, from 0 to 1, at which the shares are balanced. */
const BALANCED = 0.47;
/**
 * What a bonus of 1 is worth at full strength, as a squared distance between sounds. With more, щ
 * replaces ш before every vowel; the usual spelling of a sound should only give way in some places.
 */
const FULL = 0.007;

export type Bonuses = Readonly<Record<string, number>>;

/** Lets spellings with rare letters win over ones that sound slightly closer. */
export interface Rarity {
  bonuses: Bonuses;
  /** How much rare letters are favoured, from 0 to 1. */
  strength: number;
  /** Lowest match, in percent. No word is taken below it, so the same words are respelled at any strength. */
  minMatch: number;
}

/** What letters are worth in a search, at a strength from 0 to 1. */
export const worthOf = (bonuses: Bonuses, strength: number): Worth =>
  Object.fromEntries(Object.entries(bonuses).map(([letter, bonus]) => [letter, strength * FULL * bonus]));

/** The spelling without any favour, which every setting has to be compared with. */
const known = new WeakMap<Speller, Transliterator>();
function closestOf(speller: Speller): Transliterator {
  let spell = known.get(speller);
  if (!spell) known.set(speller, (spell = cached(speller())));
  return spell;
}

/** The strength itself and every step of the slider below it, down to 0. */
function stepsDown(strength: number): number[] {
  const below = Array.from({ length: Math.ceil(strength / RARE_STEP - 1e-9) }, (_, i) => Number((i * RARE_STEP).toFixed(9)));
  return [strength, ...below.reverse()];
}

/**
 * A word that would fall below the minimum gets the spelling of the next lower step that keeps it above. So does one that
 * would only get longer: a rare letter can take the place of others, but next to those that say the same it is a mistake,
 * as in "майа" for "мая" or "тья" for "тя". The last step favours nothing.
 */
function firstAbove(steps: readonly Transliterator[], { lengthens }: Speller, minMatch: number, ipa: string): Transliteration | null {
  const closest = steps.at(-1)!(ipa);
  if (!closest) return null;
  for (const step of steps.slice(0, -1)) {
    const result = step(ipa)!;
    if (result.match >= minMatch / 100 && (lengthens || result.text.length <= closest.text.length)) return result;
  }
  return closest;
}

export function createRareTransliterator(speller: Speller, { bonuses, strength, minMatch }: Rarity): Transliterator {
  // Without anything to favour, all steps would give the same spelling.
  const steps = (Object.keys(bonuses).length > 0 ? stepsDown(strength) : [0]).map((step) => (step === 0 ? closestOf(speller) : speller(worthOf(bonuses, step))));
  return cached((ipa) => firstAbove(steps, speller, minMatch, ipa));
}

export interface Example {
  word: string;
  /** With rare letters. */
  text: string;
  /** Without favouring any letters. */
  closest: string;
}

/**
 * Shows what favouring rare letters does to some words, the change that came in last first.
 * Changes that come in at the same strength are mostly the same swap, so one word stands for them.
 */
export function rareExamples(
  words: readonly { word: string; ipa: string }[], speller: Speller, { bonuses, strength, minMatch }: Rarity,
): Example[] {
  const steps = stepsDown(strength).map((step) => (step === 0 ? closestOf(speller) : cached(speller(worthOf(bonuses, step)))));
  const examples = new Map<number, Example>();
  for (const { word, ipa } of words) {
    const results = steps.map((_, i) => firstAbove(steps.slice(i), speller, minMatch, ipa));
    const [now, closest] = [results[0], results.at(-1)];
    if (!now || !closest || now.match < minMatch / 100 || now.text === closest.text) continue;
    const age = results.findIndex((result) => result!.text !== now.text);
    if (!examples.has(age)) examples.set(age, { word, text: now.text, closest: closest.text });
  }
  return [...examples].sort(([a], [b]) => a - b).map(([, example]) => example);
}

/** A letter without the marks and the form that only its place in a word gives it, such as σ for ς. */
const bare = (letter: string): string => letter.normalize('NFD')[0]!.toUpperCase().toLowerCase();

/**
 * Works out a bonus for each letter of a script for being rare in a language. A letter with the
 * average share or more gets none. Swapping makes rare letters more frequent, so shares and
 * bonuses are adjusted to each other until they settle: otherwise nearly every ш would become щ,
 * and ш would be the rare one. Gives nothing for a script in which hardly any word would change: where rare
 * letters have a sound of their own, there is nothing to swap.
 */
export function bonusesFor(sample: Sample, pack: ScriptPack, minMatch: number): Record<string, number> {
  if (pack.distinct) return {};
  const speller = createSpeller(pack);
  const closest = closestOf(speller);
  // Letters for sounds that the language lacks can never come up. Counting them would lower the average share, and with it what all others are worth.
  const heard = new Set(sample.ipa.flatMap((ipa) => toSegments(parseIpa(ipa)).map(({ sound }) => sound)));
  const usable = pack.graphemes.filter(({ sounds }) => sounds.split(' ').every((sound) => !EXACT.has(sound) || heard.has(sound)));
  // Without the apostrophe, which is nothing to practise.
  const letters = [...new Set(usable.flatMap(({ text }) => text.match(/\p{L}/gu) ?? []))].sort();
  const words = sample.ipa.flatMap((ipa, i) => ((closest(ipa)?.match ?? 0) >= minMatch / 100 ? [{ ipa, weight: sample.weights[i]! }] : []));
  let bonuses: Record<string, number> = {};
  let shares = new Map<string, number>();
  const sums = new Map(letters.map((letter) => [letter, 0]));

  for (let round = 0; round < ROUNDS; round++) {
    if (round === ROUNDS_TO_JUDGE) {
      const most = createRareTransliterator(speller, { bonuses, strength: 1, minMatch });
      const sum = (some: typeof words): number => some.reduce((total, { weight }) => total + weight, 0);
      if (sum(words.filter(({ ipa }) => most(ipa)!.text !== closest(ipa)!.text)) < WORTH_A_SLIDER * sum(words)) return {};
    }
    const counts = new Map(letters.map((letter) => [letter, 0]));
    let total = 0;
    const respell = createRareTransliterator(speller, { bonuses, strength: BALANCED, minMatch });
    for (const { ipa, weight } of words) {
      for (const written of respell(ipa)!.text) {
        if (!/\p{L}/u.test(written)) continue;
        const letter = counts.has(written) ? written : bare(written);
        counts.set(letter, counts.get(letter)! + weight);
        total += weight;
      }
    }
    const pace = round === 0 ? 1 : PACE;
    shares = new Map(letters.map((letter) => [letter, (1 - pace) * (shares.get(letter) ?? 0) + (pace * counts.get(letter)!) / total]));
    bonuses = Object.fromEntries(letters.map((letter) => (
      [letter, pack.favoured?.includes(letter) === false ? 0 : Math.max(0, Math.log(1 / letters.length / Math.max(shares.get(letter)!, LEAST)))])));
    if (round >= ROUNDS - ROUNDS_TO_AVERAGE) for (const letter of letters) sums.set(letter, sums.get(letter)! + bonuses[letter]!);
  }
  return Object.fromEntries(letters.map((letter) => [letter, Number((sums.get(letter)! / ROUNDS_TO_AVERAGE).toFixed(2))]).filter(([, value]) => value !== 0));
}
