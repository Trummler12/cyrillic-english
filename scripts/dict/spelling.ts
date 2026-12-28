import { isPhoneme, isVowel } from '../../src/engine/phonemes.ts';

/**
 * How letters are read, tried in this order at each place of a word: what they look like, with
 * whatever has to be before and after them, and their phonemes, with "ˈ" where the stress is.
 */
export type Letters = readonly (readonly [RegExp, string])[];

/** Reads words by rules. A word with anything that no rule covers is not read. */
export function reader(letters: Letters): (text: string) => string | null {
  const rules = letters.map(([pattern, phonemes]) => [new RegExp(pattern.source, 'uy'), phonemes] as const);
  for (const [pattern, phonemes] of rules) {
    const unknown = phonemes.split(' ').filter((one) => one && one !== 'ˈ' && !isPhoneme(one.replace('ˈ', '')));
    if (unknown.length > 0) throw new Error(`Unknown phoneme in ${pattern}: ${unknown.join(' ')}`);
  }
  return (text) => {
    const result: string[] = [];
    let stress = '';
    for (let at = 0; at < text.length;) {
      const found = rules.find(([pattern]) => {
        pattern.lastIndex = at;
        return pattern.test(text);
      });
      if (!found) return null;
      at = found[0].lastIndex;
      for (const phoneme of found[1].split(' ')) {
        if (phoneme === 'ˈ') stress = phoneme;
        else if (phoneme) {
          result.push(stress && isVowel(phoneme) ? stress + phoneme : phoneme);
          if (isVowel(phoneme)) stress = '';
        }
      }
    }
    return result.join(' ');
  };
}

const GRAVE = '\u0300';
const ACUTE = '\u0301';

/**
 * The form of a dictionary with the mark that makes the rules read it as Wiktionary has it: "libro" and
 * "l ˈiː b r o" give "lìbro". Inflected forms mostly keep it, though Wiktionary rarely says how they sound.
 */
export function marked(word: string, vowels: RegExp, fits: (text: string) => boolean): string | null {
  for (let at = 0; at < word.length; at++) {
    if (!vowels.test(word[at]!)) continue;
    for (const mark of [GRAVE, ACUTE]) {
      const text = (word.slice(0, at + 1) + mark + word.slice(at + 1)).normalize('NFC');
      if (fits(text)) return text;
    }
  }
  return null;
}

/** Longer ones mostly take the stress themselves, as in "bravìssimo". */
const LONGEST_ENDING = 2;

/** Puts the mark of one form on another that begins the same: "lìbro" and "libri" give "lìbri". */
export function carryOver(from: string, to: string): string | null {
  const text = from.normalize('NFD');
  const at = text.search(/[\u0300\u0301]/);
  const start = text.slice(0, at);
  if (at <= 0 || !to.startsWith(start) || to.length >= text.length + LONGEST_ENDING) return null;
  return (start + text[at]! + to.slice(at)).normalize('NFC');
}
