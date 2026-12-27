import type { LanguageRules } from '../rules.ts';
import type { Word } from '../words.ts';
import { pickPronunciation } from './homographs.ts';

/** Words that are abbreviations too, and read in full then. Abbreviations that are no words are not in the dictionaries. */
const SHORTENED = new Set('al app art aug co corp ed eds est ext fig figs inc jan mar max min misc no nos op sat sec sun tel vol wed'.split(' '));
/** What can follow the period of an abbreviation: "no. 5", "fig. 3", "Sat., 3 May". */
const GOES_ON = /^\.(?:[,;:]|\s+[\da-z(])/;

export function isShortened({ key }: Word, before: string, after: string): boolean {
  // "5 am" is spelled out.
  if (key === 'am') return /\d\s*$/.test(before);
  // Not for any word: whoever writes without capitals has sentences end like this.
  return SHORTENED.has(key) && GOES_ON.test(after);
}

const VOICELESS = /(?:p|t|k|f|θ)$/;
const HISSING = /(?:s|z|ʃ|ʒ|tʃ|dʒ)$/;

function shortS(ipa: string): string {
  if (HISSING.test(ipa)) return 'ɪ z';
  return VOICELESS.test(ipa) ? 's' : 'z';
}

export const english: LanguageRules = { letters: 'A-Za-z', isShortened, shortS, pickPronunciation };
