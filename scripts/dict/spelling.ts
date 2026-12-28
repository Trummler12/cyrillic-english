import { isPhoneme, isVowel } from '../../src/engine/phonemes.ts';
import { lengthened } from './convert.ts';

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


/** Consonants that come in pairs of a voiced and a voiceless one. */
const VOICELESS: Readonly<Record<string, string>> = { b: 'p', d: 't', ɡ: 'k', v: 'f', z: 's', ʒ: 'ʃ', ʐ: 'ʂ', ʑ: 'ɕ', dz: 'ts', dʒ: 'tʃ', dʐ: 'tʂ', dʑ: 'tɕ', ɟ: 'c' };
const VOICED = Object.fromEntries(Object.entries(VOICELESS).map(([voiced, voiceless]) => [voiceless, voiced]));

/**
 * Consonants next to each other are all voiced or all voiceless, as the last one is, in most Slavic languages and
 * Hungarian; at the end of a word they are mostly voiceless. The spelling does not show either.
 * `weak` ones leave those before them as they are, and `follows` are voiceless after a voiceless one.
 */
export function assimilated(phonemes: string, { weak = '', follows = '', final = true, h = 'h' }: { weak?: string; follows?: string; final?: boolean; h?: string }): string {
  const all = phonemes.split(' ');
  const [isWeak, isFollower] = [weak, follows].map((list) => new Set(list.split(' ')));
  const paired = (one: string | undefined): boolean => one !== undefined && (Object.hasOwn(VOICELESS, one) || Object.hasOwn(VOICED, one) || one === 'x');
  for (let i = 1; i < all.length; i++) {
    const before = all[i - 1]!;
    if (isFollower!.has(all[i]!) && (Object.hasOwn(VOICED, before) || before === 'x')) all[i] = VOICELESS[all[i]!]!;
  }
  for (let i = all.length - 1; i >= 0; i--) {
    const [own, next] = [all[i]!, all[i + 1] === 'ʲ' ? all[i + 2] : all[i + 1]];
    if (next === undefined ? final : paired(next) && !Object.hasOwn(VOICELESS, next)) all[i] = VOICELESS[own] ?? own;
    else if (paired(next) && Object.hasOwn(VOICELESS, next!) && !isWeak!.has(next!)) all[i] = VOICED[own] ?? own;
  }
  // What an h becomes where a consonant would be voiceless.
  if (h !== 'h') for (const [i, one] of all.entries()) if (one === 'h' && (i === all.length - 1 || Object.hasOwn(VOICED, all[i + 1]!))) all[i] = h;
  return lengthened(all.join(' '));
}

/** Puts the stress on a vowel counted from the start or, below 0, from the end. */
export function stressedAt(phonemes: string, place: number): string {
  const all = phonemes.replaceAll(/[ˈˌ]/g, '').split(' ');
  const vowels = all.flatMap((one, i) => (isVowel(one) ? [i] : []));
  const at = vowels.at(place) ?? vowels[0];
  return all.map((one, i) => (i === at ? `ˈ${one}` : one)).join(' ');
}
