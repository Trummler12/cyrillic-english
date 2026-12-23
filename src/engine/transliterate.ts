import { isVowel, parseIpa, stripStress } from './phonemes.ts';
import type { Fit, Position, Rule, ScriptPack } from './script-pack.ts';

export interface Transliteration {
  text: string;
  /** The worst fit used anywhere in the word. */
  fit: Fit;
}

export type Transliterator = (ipa: string, tolerance: Fit) => Transliteration | null;

// One worse fit must outweigh any number of better ones.
const COST: Record<Fit, number> = { 0: 0, 1: 1, 2: 100, 3: 10_000 };
// Breaks ties in favour of fewer, longer rules ("ts" as one letter, not two).
const RULE_COST = 0.01;

interface Step extends Transliteration {
  cost: number;
}

export function createTransliterator(pack: ScriptPack): Transliterator {
  const byFirst = new Map<string, { rule: Rule; from: string[] }[]>();
  for (const rule of pack.rules) {
    const from = rule.from.split(' ');
    const list = byFirst.get(from[0]!) ?? [];
    list.push({ rule, from });
    byFirst.set(from[0]!, list);
  }

  return (ipa, tolerance) => {
    const phonemes = parseIpa(ipa).map(stripStress);
    const best: (Step | undefined)[] = new Array(phonemes.length + 1);
    best[0] = { text: '', fit: 0, cost: 0 };

    for (let i = 0; i < phonemes.length; i++) {
      const base = best[i];
      if (!base) continue;
      const position: Position = i === 0 ? 'start' : isVowel(phonemes[i - 1]!) ? 'vowel' : 'consonant';
      for (const { rule, from } of byFirst.get(phonemes[i]!) ?? []) {
        if (rule.fit > tolerance) continue;
        if (rule.after && !rule.after.includes(position)) continue;
        if (!from.every((p, k) => phonemes[i + k] === p)) continue;
        const end = i + from.length;
        const cost = base.cost + COST[rule.fit] + RULE_COST;
        if (best[end] && best[end].cost <= cost) continue;
        best[end] = { text: base.text + rule.to, fit: Math.max(base.fit, rule.fit) as Fit, cost };
      }
    }

    const done = best[phonemes.length];
    return done ? { text: done.text, fit: done.fit } : null;
  };
}

/** Carries "Word" and "WORD" over to the new spelling. */
export function matchCase(original: string, text: string): string {
  if (original.length > 1 && original === original.toUpperCase()) return text.toUpperCase();
  if (/^[A-Z]/.test(original)) return text.charAt(0).toUpperCase() + text.slice(1);
  return text;
}
