export interface Word {
  text: string;
  /** Lower-cased and with a straight apostrophe, as the dictionaries spell it. */
  key: string;
  start: number;
  end: number;
}

const patterns = new Map<string, RegExp>();

/** Marks the stress in dictionaries and encyclopedias of languages whose own letters have no accents: "Ко́шка". */
export const STRESS_MARK = '\u0301';

/** In small letters. Turkish has two i, so that "I" is a big "ı" where the `letters` have one, and "İ" is a big "i". */
export const lower = (text: string, letters = ''): string => (letters.includes('ı') ? text.replaceAll('I', 'ı') : text).replaceAll('İ', 'i').toLowerCase();

/** Combining accents, soft hyphens and zero-width characters sit inside words. Addresses and names of files, such as ".github" and "package-lock.json", are none. Without a limit on the parts of a name, a long chain such as "Ala-Gly-Ser-…" would take seconds. */
function patternFor(letters: string): RegExp {
  let pattern = patterns.get(letters);
  if (!pattern) {
    const inside = String.raw`\p{L}\p{N}\p{M}\u00AD\u200B-\u200D_@/\\`;
    pattern = new RegExp(
      String.raw`(?<![${inside}#]|\p{L}\.|(?<![^\s\p{Ps}\p{Pi}"'])\.)[${letters}]+(?:['’ʼ][${letters}]+)*(?![${inside}]|(?:-[\p{L}\p{N}]+){0,9}\.\p{L})`, 'gu',
    );
    patterns.set(letters, pattern);
  }
  return pattern;
}

/** Finds the words that are made of certain letters only, given as in a character class. */
export function findWords(text: string, letters: string): Word[] {
  const marked = letters.includes(STRESS_MARK);
  return Array.from(text.matchAll(patternFor(letters)), (m) => ({
    text: m[0],
    key: lower(marked ? m[0].replaceAll(STRESS_MARK, '') : m[0], letters).replaceAll(/[’ʼ]/g, "'"),
    start: m.index,
    end: m.index + m[0].length,
  }));
}

/** "US" or "IT" is spelled out, not read as the word "us" or "it". `words` are those of the sentence. */
export function isAcronym(word: string, sentence: string, words: readonly Word[]): boolean {
  if (word.length < 2 || word !== word.toUpperCase()) return false;
  // Two capital words on their own, as in a table cell, are not a sentence in capitals yet.
  return sentence !== sentence.toUpperCase() || words.length < 3;
}
