export interface Word {
  text: string;
  /** Lower-cased and with a straight apostrophe, as the dictionaries spell it. */
  key: string;
  start: number;
  end: number;
}

// Combining accents, soft hyphens and zero-width characters sit inside words.
const WORD =
  /(?<![\p{L}\p{N}\p{M}\u00AD\u200B-\u200D_@#/\\]|\p{L}\.)[A-Za-z]+(?:['’][A-Za-z]+)*(?![\p{L}\p{N}\p{M}\u00AD\u200B-\u200D_@/\\]|\.\p{L})/gu;

export function findWords(text: string): Word[] {
  return Array.from(text.matchAll(WORD), (m) => ({
    text: m[0],
    key: m[0].toLowerCase().replaceAll('’', "'"),
    start: m.index,
    end: m.index + m[0].length,
  }));
}

/** Words that are abbreviations too, and read in full then. Abbreviations that are no words are not in the dictionaries. */
const SHORTENED = new Set('al app art aug co corp ed eds est ext fig figs inc jan mar max min misc no nos op sat sec sun tel vol wed'.split(' '));
/** What can follow the period of an abbreviation: "no. 5", "fig. 3", "Sat., 3 May". */
const GOES_ON = /^\.(?:[,;:]|\s+[\da-z(])/;

/** Whether a word stands for a longer one here, going by the text before and after it. */
export function isShortened({ key }: Word, before: string, after: string): boolean {
  // "5 am" is spelled out.
  if (key === 'am') return /\d\s*$/.test(before);
  // Not for any word: whoever writes without capitals has sentences end like this.
  return SHORTENED.has(key) && GOES_ON.test(after);
}

/** "US" or "IT" is spelled out, not read as the word "us" or "it". */
export function isAcronym(word: string, sentence: string): boolean {
  if (word.length < 2 || word !== word.toUpperCase()) return false;
  // Two capital words on their own, as in a table cell, are not a sentence in capitals yet.
  return sentence !== sentence.toUpperCase() || findWords(sentence).length < 3;
}
