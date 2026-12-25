import { parseIpa } from './phonemes.ts';
import { distance, isVowelLike, type Segment, softening, toSegments } from './phonetics.ts';
import type { Grapheme, Position, ScriptPack } from './script-pack.ts';

export interface Transliteration {
  text: string;
  /** How well the spelling sounds like the word, from 0 to 1. */
  match: number;
}

export type Transliterator = (ipa: string) => Transliteration | null;

/** What letters are worth, in the unit of the costs below. A letter that is not listed is worth nothing. */
export type Worth = Readonly<Record<string, number>>;
/** Prepares the search for the spelling that sounds closest, after taking off what its letters are worth. */
export type Speller = (worth?: Worth) => Transliterator;

// Prefers one letter over two that sound the same.
const LETTER_COST = 1e-6;

/** Lets spellings with rare letters win over ones that sound slightly closer. */
export interface Rarity {
  worth: Worth;
  /** Lowest match, in percent. No word is taken below it, so the same words are respelled whatever letters are worth. */
  minMatch: number;
}

export function createTransliterator(pack: ScriptPack): Transliterator {
  // Running text repeats a small set of words over and over.
  return cached(createSpeller(pack)());
}

/** The speller holds the slow part and depends on no setting, so it can be kept when they change. */
export function createRareTransliterator(speller: Speller, { worth, minMatch }: Rarity): Transliterator {
  const [rarest, closest] = [speller(worth), speller()];
  return cached((ipa) => {
    const rare = rarest(ipa);
    return rare && rare.match >= minMatch / 100 ? rare : closest(ipa);
  });
}

/** Keeps the results. The first argument has to tell all different calls apart. */
function cached<Rest extends unknown[], Result>(work: (key: string, ...rest: Rest) => Result): (key: string, ...rest: Rest) => Result {
  const known = new Map<string, Result>();
  return (key, ...rest) => {
    let result = known.get(key);
    if (result === undefined) known.set(key, (result = work(key, ...rest)));
    return result;
  };
}

interface Option {
  grapheme: Grapheme;
  leaves: Position;
  /** Number of sounds it stands for. */
  length: number;
  cost: number;
}

interface Way {
  text: string;
  cost: number;
  /** The cost less what the letters are worth. */
  rank: number;
}

interface Step extends Way {
  leaves: Position;
  length: number;
}

export function createSpeller(pack: ScriptPack): Speller {
  const graphemes = pack.graphemes.map((grapheme) => {
    const sounds = grapheme.sounds.split(' ');
    const leaves: Position = grapheme.leaves ?? (isVowelLike(sounds.at(-1)!) ? 'vowel' : 'consonant');
    return { grapheme, sounds, leaves };
  });
  const longest = Math.max(...graphemes.map(({ sounds }) => sounds.length));

  // Comparing sounds is the slow part, and words share most of their short runs of sounds.
  const optionsFor = cached((_key, run: readonly Segment[]): Option[] => graphemes.flatMap(({ grapheme, sounds, leaves }) => {
    const covered = run.slice(0, sounds.length);
    if (covered.length < sounds.length || (grapheme.unstressed && covered.some(({ stressed }) => stressed))) return [];
    // Squares make one wrong sound weigh more than several slightly shifted ones.
    const cost =
      sounds.reduce((sum, sound, k) => sum + distance(sound, covered[k]!.sound) ** 2, 0) +
      (grapheme.softens ? softening(covered[0]!.sound) ** 2 : 0) +
      (grapheme.penalty ?? 0) ** 2 +
      LETTER_COST * grapheme.text.length;
    return [{ grapheme, leaves, length: sounds.length, cost }];
  }));

  return (worth = {}) => {
    // Of the letters that can come next, only the best of each kind and length can be part of the best spelling.
    const stepsFor = cached((key, position: Position, run: readonly Segment[]): Step[] => {
      const steps = new Map<string, Step>();
      for (const { grapheme, leaves, length, cost } of optionsFor(key.slice(key.indexOf(' ') + 1), run)) {
        if (!allowed(grapheme, position)) continue;
        const { text } = grapheme;
        const rank = cost - [...text].reduce((sum, letter) => sum + (worth[letter] ?? 0), 0);
        const kind = leaves + length;
        if (rank < (steps.get(kind)?.rank ?? Infinity)) steps.set(kind, { text, cost, rank, leaves, length });
      }
      return [...steps.values()];
    });

    return (ipa) => {
      const segments = toSegments(parseIpa(ipa));
      const names = segments.map(({ sound, stressed }) => (stressed ? `${sound}'` : sound));
      // The best way to each point, one for every kind of letter that can precede it.
      const best = Array.from({ length: segments.length + 1 }, () => new Map<Position, Way>());
      best[0]!.set('start', { text: '', cost: 0, rank: 0 });

      for (let i = 0; i < segments.length; i++) {
        const run = segments.slice(i, i + longest);
        const name = names.slice(i, i + longest).join(' ');
        for (const [position, base] of best[i]!) {
          for (const { text, cost, rank, leaves, length } of stepsFor(`${position} ${name}`, position, run)) {
            const ways = best[i + length]!;
            if (base.rank + rank < (ways.get(leaves)?.rank ?? Infinity)) {
              ways.set(leaves, { text: base.text + text, cost: base.cost + cost, rank: base.rank + rank });
            }
          }
        }
      }

      const done = [...best[segments.length]!.values()].sort((a, b) => a.rank - b.rank)[0];
      if (!done || segments.length === 0) return null;
      return { text: done.text, match: 1 - Math.sqrt(done.cost / segments.length) };
    };
  };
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
