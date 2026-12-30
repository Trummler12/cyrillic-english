import { isVowel, withoutWritten } from '../../src/engine/phonemes.ts';
import type { Language } from '../../src/shared/catalog.ts';
import type { Dict } from './sources.ts';

/** How likely each sound stands for some letters. */
type Chances = ReadonlyMap<string, ReadonlyMap<string, number>>;
interface Pair {
  sounds: readonly string[];
  letters: string;
}

/** The most letters for one sound, as in "eau" and "tch". */
const MOST = 3;
const ROUNDS = 8;
/** Learning from every word would change next to nothing and take minutes. */
const LEARNED = 10_000;
/** Before anything is known, one letter for each sound is the most likely, and several are more likely than none. */
const AT_FIRST = [0.05, 1, 0.1, 0.02];
const UNSEEN = 1e-12;

const chanceOf = (chances: Chances | null, sound: string, letters: string): number =>
  (chances ? chances.get(sound)?.get(letters) ?? 0 : AT_FIRST[letters.length]!);

/**
 * Learns which letters stand for which sound, from nothing but words and their sounds: all ways to divide the letters
 * among the sounds are weighed by what is known so far, and what is seen more often in them counts more in the next round.
 */
function learn(pairs: readonly Pair[]): Chances {
  let chances: Chances | null = null;
  for (let round = 0; round < ROUNDS; round++) {
    const seen = new Map<string, Map<string, number>>();
    for (const { sounds, letters } of pairs) {
      const [n, m] = [sounds.length, letters.length];
      const table = (): number[][] => Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
      // The sum of all ways up to a point, and of all ways from there to the end.
      const [before, after] = [table(), table()];
      before[0]![0] = 1;
      after[n]![m] = 1;
      const each = (i: number, visit: (from: number, to: number, chance: number) => void): void => {
        for (let from = 0; from <= m; from++) {
          for (let to = from; to <= Math.min(m, from + MOST); to++) visit(from, to, chanceOf(chances, sounds[i]!, letters.slice(from, to)));
        }
      };
      for (let i = 0; i < n; i++) each(i, (from, to, chance) => { before[i + 1]![to]! += before[i]![from]! * chance; });
      const whole = before[n]![m]!;
      if (whole === 0) continue;
      for (let i = n - 1; i >= 0; i--) each(i, (from, to, chance) => { after[i]![from]! += after[i + 1]![to]! * chance; });
      sounds.forEach((sound, i) => each(i, (from, to, chance) => {
        const share = (before[i]![from]! * chance * after[i + 1]![to]!) / whole;
        if (share < 1e-6) return;
        const own = seen.get(sound) ?? new Map<string, number>();
        const text = letters.slice(from, to);
        seen.set(sound, own.set(text, (own.get(text) ?? 0) + share));
      }));
    }
    chances = new Map([...seen].map(([sound, own]) => {
      const sum = [...own.values()].reduce((total, one) => total + one, 0);
      return [sound, new Map([...own].map(([text, one]) => [text, one / sum]))];
    }));
  }
  return chances!;
}

/** Divides the letters of a word among its sounds in the most likely way, or returns null if there is none. */
function divide(chances: Chances, { sounds, letters }: Pair): string[] | null {
  const [n, m] = [sounds.length, letters.length];
  const best = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(-Infinity));
  const taken = best.map((row) => row.map(() => 0));
  best[0]![0] = 0;
  for (let i = 0; i < n; i++) {
    for (let from = 0; from <= m; from++) {
      if (best[i]![from] === -Infinity) continue;
      for (let count = 0; count <= Math.min(MOST, m - from); count++) {
        const value = best[i]![from]! + Math.log(chanceOf(chances, sounds[i]!, letters.slice(from, from + count)) + UNSEEN);
        if (value <= best[i + 1]![from + count]!) continue;
        best[i + 1]![from + count] = value;
        taken[i + 1]![from + count] = count;
      }
    }
  }
  if (best[n]![m] === -Infinity) return null;
  const parts: string[] = [];
  for (let i = n, at = m; i > 0; i--) {
    const count = taken[i]![at]!;
    parts.unshift(letters.slice(at - count, at));
    at -= count;
  }
  return parts;
}

/** Which vowels are weak in a language, and the letters that say nothing new about them, such as an a for an a. */
export type Weak = Readonly<Record<string, string>>;

/** The languages whose weak vowels are spelled with letters of other vowels. */
export const WEAK: Partial<Record<Language, Weak>> = {
  en: { ə: '' },
  ru: { a: 'a', i: 'i' },
  ca: { ə: '', u: 'u' },
  // As in "oktober" and "politik".
  no: { ʊ: 'u' },
  sv: { ʊ: 'u' },
};

const LATIN: Readonly<Record<string, string>> = { y: 'i', à: 'a', è: 'e', é: 'e', í: 'i', ï: 'i', ò: 'o', ó: 'o', ú: 'u', ü: 'u', а: 'a', я: 'a', е: 'e', ё: 'o', э: 'e', и: 'i', ы: 'i', о: 'o', у: 'u', ю: 'u' };
const plain = (phoneme: string): string => phoneme.replace(/[ˈˌː]/g, '');
const pairOf = (word: string, ipa: string): Pair => ({ sounds: ipa.split(' ').map(plain), letters: word.replaceAll("'", '') });

/**
 * Adds the written letter to each weak vowel: "ˈæ d ə m" of "adam" becomes "ˈæ d ə/a m". Such a vowel has lost its own
 * colour, so that nothing else tells which letter readers would expect. The one of the British "later" stays as it is: its
 * letter is only there because of an r that is not heard.
 */
export function withWritten(dict: Dict, weak: Weak): Dict {
  // In a fixed order, so that the same words always give the same result.
  const sorted = [...dict].sort(([a], [b]) => (a < b ? -1 : 1)).map(([word, list]) => [word, list.map(withoutWritten)] as const);
  const listed = sorted.flatMap(([word, list]) => list.map((ipa) => pairOf(word, ipa.replace('^', ''))));
  const step = Math.max(1, Math.floor(listed.length / LEARNED));
  const chances = learn(listed.filter((_, i) => i % step === 0));
  const marked = (word: string, ipa: string): string => {
    const phonemes = ipa.split(' ');
    if (!phonemes.some((one) => one in weak)) return ipa;
    const parts = divide(chances, pairOf(word, ipa.replace('^', '')));
    return phonemes.map((phoneme, i) => {
      // One with stress has its full sound.
      const known = weak[phoneme];
      let own = parts?.[i] ?? '';
      const next = phonemes[i + 1];
      // An i before another vowel is there for the consonant, as in "equation", or is no sound of its own, as in "aluminium".
      if (own.endsWith('i') && next && !isVowel(next)) own += parts![i + 1];
      own = own.replace(/[ʃʒ]$/.test(phonemes[i - 1] ?? '') ? /^[^aeiou]*i(?=[aeou])/ : /^[^aeiou]*i(?=[eou])/, '');
      // An "ou" is an u, as in "famous" and "Plymouth", but not in "labour".
      if (!/^[ɹr]/.test(next ?? '')) own = own.replace(/^o(?=u)/, '');
      const [letter] = own.match(/[aeiouyàèéíïòóúüаеёиоуыэюя]/u) ?? [];
      if (known === undefined || !letter) return phoneme;
      const vowel = LATIN[letter] ?? letter;
      const silent = parts![i]!.includes('r') && !/^[ɹr]/.test(phonemes[i + 1] ?? '');
      return known.includes(vowel) || silent ? phoneme : `${phoneme}/${vowel}`;
    }).join(' ');
  };
  return new Map(sorted.map(([word, list]) => [word, list.map((ipa) => marked(word, ipa))]));
}
