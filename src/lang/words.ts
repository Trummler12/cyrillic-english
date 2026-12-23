export interface Word {
  text: string;
  /** Lower-cased and with a straight apostrophe, as the dictionaries spell it. */
  key: string;
  start: number;
  end: number;
}

const WORD = /(?<![\p{L}\p{N}_@#/\\]|\p{L}\.)[A-Za-z]+(?:['’][A-Za-z]+)*(?![\p{L}\p{N}_@/\\]|\.\p{L})/gu;

export function findWords(text: string): Word[] {
  return Array.from(text.matchAll(WORD), (m) => ({
    text: m[0],
    key: m[0].toLowerCase().replaceAll('’', "'"),
    start: m.index,
    end: m.index + m[0].length,
  }));
}

/** "US" or "IT" is spelled out, not read as the word "us" or "it". */
export function isAcronym(word: string, sentence: string): boolean {
  if (word.length < 2 || word !== word.toUpperCase()) return false;
  return sentence !== sentence.toUpperCase();
}
