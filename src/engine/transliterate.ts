import { parseIpa } from './phonemes.ts';
import { distance, isVowelLike, softening, toSegments } from './phonetics.ts';
import type { Grapheme, Position, ScriptPack } from './script-pack.ts';

export interface Transliteration {
  text: string;
  /** How well the spelling sounds like the word, from 0 to 1. */
  match: number;
}

export type Transliterator = (ipa: string) => Transliteration | null;
/** Lists several spellings of a word, the best one first. */
export type Speller = (ipa: string) => readonly Transliteration[];

// Prefers one letter over two that sound the same.
const LETTER_COST = 1e-6;
// Sums of the same numbers can differ in the last digit, depending on the order.
const ROUNDING = 1e-9;

/** Lets a spelling with rare letters win over one that sounds slightly closer. */
export interface Rarity {
  /** What a letter is worth, in percentage points of the match at full strength. */
  bonuses: Readonly<Record<string, number>>;
  /** From 0 to 1: how much the bonuses count, and also the most that a word may lose, in percentage points. */
  strength: number;
  /** Lowest match, in percent. No word is taken below it, so the same words are respelled at any strength. */
  minMatch: number;
}

interface Step {
  grapheme: Grapheme;
  leaves: Position;
  end: number;
  cost: number;
}

export function createTransliterator(pack: ScriptPack): Transliterator {
  const near = createSpeller(pack, 0);
  return (ipa) => near(ipa)[0] ?? null;
}

/**
 * Prefers spellings with rare letters as far as `rarity` allows. `near` has to list the spellings at
 * least that far. It does the slow part and depends on no setting, so it can be kept when they change.
 */
export function createRareTransliterator(near: Speller, { bonuses, strength, minMatch }: Rarity): Transliterator {
  const worth = ({ text, match }: Transliteration): number =>
    100 * match + strength * [...text].reduce((sum, letter) => sum + (bonuses[letter] ?? 0), 0);
  return (ipa) => {
    const [best, ...others] = near(ipa);
    if (!best) return null;
    const lowest = Math.max(minMatch / 100, best.match - strength / 100 - ROUNDING);
    return others
      .filter(({ match }) => match >= lowest)
      .reduce((a, b) => (worth(b) > worth(a) ? b : a), best);
  };
}

/** Running text repeats a small set of words over and over. */
function remembered(spell: Speller): Speller {
  const known = new Map<string, readonly Transliteration[]>();
  return (ipa) => {
    let result = known.get(ipa);
    if (!result) known.set(ipa, (result = spell(ipa)));
    return result;
  };
}

/** Lists the spellings of a word whose match is at most `points` percentage points below the best one, which comes first. */
export function createSpeller(pack: ScriptPack, points: number): Speller {
  const graphemes = pack.graphemes.map((grapheme) => {
    const sounds = grapheme.sounds.split(' ');
    const leaves: Position = grapheme.leaves ?? (isVowelLike(sounds.at(-1)!) ? 'vowel' : 'consonant');
    return { grapheme, sounds, leaves };
  });

  return remembered((ipa) => {
    const segments = toSegments(parseIpa(ipa));
    const length = segments.length;
    if (length === 0) return [];
    const steps = segments.map((_, start) => graphemes.flatMap(({ grapheme, sounds, leaves }): Step[] => {
      const end = start + sounds.length;
      if (end > length) return [];
      const covered = segments.slice(start, end);
      if (grapheme.unstressed && covered.some((s) => s.stressed)) return [];
      // Squares make one wrong sound weigh more than several slightly shifted ones.
      const cost =
        sounds.reduce((sum, sound, k) => sum + distance(sound, covered[k]!.sound) ** 2, 0) +
        (grapheme.softens ? softening(covered[0]!.sound) ** 2 : 0) +
        (grapheme.penalty ?? 0) ** 2 +
        LETTER_COST * grapheme.text.length;
      return [{ grapheme, leaves, end, cost }];
    }));

    // The least that the rest of the word costs, for every kind of letter that can precede it.
    const known = segments.map(() => new Map<Position, number>());
    const rest = (at: number, position: Position): number => {
      if (at === length) return 0;
      let least = known[at]!.get(position);
      if (least === undefined) {
        least = Infinity;
        for (const { grapheme, leaves, end, cost } of steps[at]!) {
          if (allowed(grapheme, position)) least = Math.min(least, cost + rest(end, leaves));
        }
        known[at]!.set(position, least);
      }
      return least;
    };

    const least = rest(0, 'start');
    if (least === Infinity) return [];
    const matchAt = (cost: number): number => 1 - Math.sqrt(cost / length);
    const most = length * (1 - matchAt(least) + points / 100) ** 2 + ROUNDING;
    const costs = new Map<string, number>();
    const follow = (at: number, position: Position, text: string, cost: number): void => {
      if (at === length) {
        costs.set(text, Math.min(cost, costs.get(text) ?? Infinity));
        return;
      }
      for (const step of steps[at]!) {
        if (!allowed(step.grapheme, position) || cost + step.cost + rest(step.end, step.leaves) > most) continue;
        follow(step.end, step.leaves, text + step.grapheme.text, cost + step.cost);
      }
    };
    follow(0, 'start', '', 0);
    return [...costs].sort(([, a], [, b]) => a - b).map(([text, cost]) => ({ text, match: matchAt(cost) }));
  });
}

const allowed = ({ after }: Grapheme, position: Position): boolean => !after || after.includes(position);

export interface Spelling extends Transliteration {
  script: string;
}

/** Spells a word in the first of several scripts that matches it well enough. */
export function spellInFirst(
  scripts: readonly { id: string; transliterate: Transliterator; minMatch: number }[],
): (ipa: string) => Spelling | null {
  return (ipa) => {
    for (const { id, transliterate, minMatch } of scripts) {
      const result = transliterate(ipa);
      if (result && result.match >= minMatch / 100) return { ...result, script: id };
    }
    return null;
  };
}

/** Carries "Word" and "WORD" over to the new spelling. */
export function matchCase(original: string, text: string): string {
  if (original.length > 1 && original === original.toUpperCase()) return text.toUpperCase();
  if (/^[A-Z]/.test(original)) return text.charAt(0).toUpperCase() + text.slice(1);
  return text;
}
