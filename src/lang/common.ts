import type { Dictionary } from './dictionary.ts';
import type { LanguageRules } from './rules.ts';

/** What can follow the period of an abbreviation: "n. 5", "art., …". */
const GOES_ON = /^\.(?:[,;:]|\s+[\d\p{Ll}(])/u;

export interface Traits {
  letters: string;
  /** Words that are abbreviations too, divided by spaces. */
  shortened?: string;
  /** Short words that lose their vowel in front of another one, with the apostrophe, and how they sound: "l'". */
  heads?: Readonly<Record<string, string>>;
  /** Whether words are joined freely and every letter sounds the same wherever it stands, so that it does not matter where one is cut. */
  joins?: boolean;
}

/** The rules of a language whose words are read the same wherever they stand. */
export function commonRules({ letters, shortened = '', heads, joins }: Traits): LanguageRules {
  const abbreviations = new Set(shortened.split(' '));
  return {
    letters,
    // "5 m" and "p. es." are read in full.
    isShortened: ({ key }, before, after) => (key.length === 1 && (/^\.(?!\s*$)/.test(after) || /\d\s*$/.test(before)))
      || (abbreviations.has(key) && GOES_ON.test(after)),
    compound: heads ? (dict, word) => elided(heads, dict, word) : joins ? joined : undefined,
    // What the dictionary has several pronunciations of are different words.
    pickPronunciation: (_word, variants) => (variants.length === 1 ? variants[0]! : null),
  };
}

/** The shortest part a word is cut into, so that no ending counts as one. */
const SHORTEST = 3;

/** From the longest first part on. The main stress is on the first one. */
function joined(dict: Dictionary, word: string): string[] | null {
  for (let at = word.length - SHORTEST; at >= SHORTEST; at--) {
    const first = dict.get(word.slice(0, at));
    if (!first || first.includes('|')) continue;
    const rest = dict.get(word.slice(at)) ?? joined(dict, word.slice(at))?.[0];
    if (rest && !rest.includes('|')) return [`${first} ${rest.replaceAll('ˌ', '').replace('ˈ', 'ˌ')}`];
  }
  return null;
}

/** No dictionary has every pair as in "l'amico", so the two parts are looked up by themselves. */
function elided(heads: Readonly<Record<string, string>>, dict: Dictionary, word: string): string[] | null {
  const cut = word.indexOf("'") + 1;
  const head = heads[word.slice(0, cut)];
  const rest = cut > 0 && head !== undefined ? dict.get(word.slice(cut)) : undefined;
  return rest ? rest.split('|').map((ipa) => `${head} ${ipa}`) : null;
}
