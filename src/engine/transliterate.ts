import { parseIpa } from './phonemes.ts';
import { distance, isVowelLike, toSegments } from './phonetics.ts';
import type { Grapheme, Position, ScriptPack } from './script-pack.ts';

export interface Transliteration {
  text: string;
  /** How well the spelling sounds like the word, from 0 to 1. */
  match: number;
}

export type Transliterator = (ipa: string) => Transliteration | null;

// Prefers one letter over two that sound the same.
const LETTER_COST = 1e-6;

export function createTransliterator(pack: ScriptPack): Transliterator {
  const graphemes = pack.graphemes.map((grapheme) => ({ grapheme, sounds: grapheme.sounds.split(' ') }));

  const spell = (ipa: string): Transliteration | null => {
    const segments = toSegments(parseIpa(ipa));
    const best: ({ text: string; cost: number } | undefined)[] = new Array(segments.length + 1);
    best[0] = { text: '', cost: 0 };

    for (let i = 0; i < segments.length; i++) {
      const base = best[i];
      if (!base) continue;
      const position: Position = i === 0 ? 'start' : isVowelLike(segments[i - 1]!.sound) ? 'vowel' : 'consonant';
      for (const { grapheme, sounds } of graphemes) {
        const end = i + sounds.length;
        if (end > segments.length || !allowed(grapheme, position)) continue;
        const covered = segments.slice(i, end);
        if (grapheme.unstressed && covered.some((s) => s.stressed)) continue;
        // Squares make one wrong sound weigh more than several slightly shifted ones.
        const cost =
          base.cost +
          sounds.reduce((sum, sound, k) => sum + distance(sound, covered[k]!.sound) ** 2, 0) +
          (grapheme.penalty ?? 0) ** 2 +
          LETTER_COST * grapheme.text.length;
        if (!best[end] || cost < best[end].cost) best[end] = { text: base.text + grapheme.text, cost };
      }
    }

    const done = best[segments.length];
    if (!done || segments.length === 0) return null;
    return { text: done.text, match: 1 - Math.sqrt(done.cost / segments.length) };
  };

  // Running text repeats a small set of words over and over.
  const known = new Map<string, Transliteration | null>();
  return (ipa) => {
    let result = known.get(ipa);
    if (result === undefined) known.set(ipa, (result = spell(ipa)));
    return result;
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
