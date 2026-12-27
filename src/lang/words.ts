export interface Word {
  text: string;
  /** Lower-cased and with a straight apostrophe, as the dictionaries spell it. */
  key: string;
  start: number;
  end: number;
}

const patterns = new Map<string, RegExp>();

/** Combining accents, soft hyphens and zero-width characters sit inside words. */
function patternFor(letters: string): RegExp {
  let pattern = patterns.get(letters);
  if (!pattern) {
    const inside = String.raw`\p{L}\p{N}\p{M}\u00AD\u200B-\u200D_@/\\`;
    pattern = new RegExp(
      String.raw`(?<![${inside}#]|\p{L}\.)[${letters}]+(?:['’][${letters}]+)*(?![${inside}]|\.\p{L})`, 'gu',
    );
    patterns.set(letters, pattern);
  }
  return pattern;
}

/** Finds the words that are made of certain letters only, given as in a character class. */
export function findWords(text: string, letters: string): Word[] {
  return Array.from(text.matchAll(patternFor(letters)), (m) => ({
    text: m[0],
    key: m[0].toLowerCase().replaceAll('’', "'"),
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
