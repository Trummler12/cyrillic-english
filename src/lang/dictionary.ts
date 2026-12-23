export type Dictionary = Map<string, string>;

export function parseDictionary(tsv: string): Dictionary {
  const dict: Dictionary = new Map();
  for (const line of tsv.split('\n')) {
    const tab = line.indexOf('\t');
    if (tab > 0) dict.set(line.slice(0, tab), line.slice(tab + 1));
  }
  return dict;
}

const VOICELESS = /(?:p|t|k|f|θ)$/;
const HISSING = /(?:s|z|ʃ|ʒ|tʃ|dʒ)$/;

/** Returns all pronunciations of a lower-cased word, or null. */
export function lookUp(dict: Dictionary, word: string): string[] | null {
  const direct = dict.get(word);
  if (direct) return direct.split('|');

  if (word.endsWith("'s")) {
    const stem = dict.get(word.slice(0, -2));
    return stem ? stem.split('|').map(addPossessive) : null;
  }
  return null;
}

function addPossessive(ipa: string): string {
  if (HISSING.test(ipa)) return `${ipa} ɪ z`;
  return `${ipa} ${VOICELESS.test(ipa) ? 's' : 'z'}`;
}
