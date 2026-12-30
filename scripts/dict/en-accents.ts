import { isVowel, stripStress } from '../../src/engine/phonemes.ts';
import type { Dict } from './sources.ts';

/**
 * Which vowel an accent has where British has another one. They differ in the same way in nearly all words, so that a
 * table does; how often it is right is in docs/contributing/pronunciation-data.md. The second half of a diphthong
 * that no other language has is a sound of its own here.
 */
type Shifts = Readonly<Record<string, string>>;

const AUSTRALIAN: Shifts = {
  ɛ: 'e', ɒ: 'ɔ', ʌ: 'ɐ', 'ɑː': 'aː', 'ɔː': 'oː', 'uː': 'ʉː', u: 'ʉ', eɪ: 'æ j', aɪ: 'ɑ j', ɔɪ: 'oj', əʊ: 'ə w', aʊ: 'æ w', ɛə: 'eː',
};
const NEW_ZEALAND: Shifts = {
  ɛ: 'e', æ: 'ɛ', ɪ: 'ə', ʌ: 'ɐ', 'ɑː': 'aː', 'ɔː': 'oː', 'uː': 'ʉː', u: 'ʉ', 'ɜː': 'øː', eɪ: 'æ j', aɪ: 'ɑ j', ɔɪ: 'oj', əʊ: 'ɐ w', aʊ: 'æ w', ɛə: 'e ə',
};
/** Long and short vowels sound the same, and "pull" rhymes with "pool", "cot" with "caught". */
const SCOTTISH: Shifts = {
  æ: 'a', 'ɑː': 'a', ɒ: 'ɔ', 'ɔː': 'ɔ', ʊ: 'ʉ', 'uː': 'ʉ', u: 'ʉ', 'iː': 'i', i: 'e', eɪ: 'e', əʊ: 'o', aɪ: 'ʌ j', ɔɪ: 'ɔj', aʊ: 'ʌ w', ɪə: 'i ə', ɛə: 'e', ʊə: 'ʉ',
};
/** Before an r that British is silent about, some have another one. */
const SCOTTISH_BEFORE_R: Shifts = { ...SCOTTISH, ɪə: 'i' };

const marked = (phoneme: string, shifts: Shifts): string => {
  const plain = stripStress(phoneme);
  return phoneme.slice(0, phoneme.length - plain.length) + (shifts[plain] ?? plain);
};
const shift = (ipa: string, shifts: Shifts): string => ipa.split(' ').map((phoneme) => marked(phoneme, shifts)).join(' ');

export const australian = (british: string): string => shift(british, AUSTRALIAN);
export const newZealand = (british: string): string => shift(british, NEW_ZEALAND);

/** Which of the vowels that others have as one before an r is meant: "bird", "heard" and "word" do not rhyme. The spelling tells. */
function beforeR(word: string): string {
  const spelled = /(?:ear|er|ir|yr|our|ur|or)/.exec(word)?.[0];
  return spelled === 'ir' || spelled === 'yr' ? 'ɪ' : spelled === 'er' || spelled === 'ear' ? 'ɛ' : 'ʌ';
}

/** The vowels are those of British, but every r of American is heard. Null where the two are not the same word but for that. */
export function scottish(word: string, british: string, american: string): string | null {
  const theirs = american.split(' ');
  const vowels = theirs.flatMap((phoneme, i) => (isVowel(phoneme) ? [i] : []));
  // The end of "media" and "actual" is one vowel in British.
  const ours = [british, british.replaceAll('ɪə', 'i ə'), british.replaceAll('ʊə', 'ʊ ə')].map((ipa) => ipa.split(' ')).find((phonemes) => phonemes.filter(isVowel).length === vowels.length);
  if (!ours) return null;
  let at = 0;
  return ours.flatMap((phoneme, i) => {
    if (!isVowel(phoneme)) return [phoneme];
    const after = vowels[at++]! + 1;
    const r = theirs[after] === 'ɹ';
    // British has the r in front of a vowel itself. If it lacks one, the American vowel there is another, as in "laboratory".
    const silent = r && ours[i + 1] !== 'ɹ' && !(theirs[after + 1] && isVowel(theirs[after + 1]!));
    if (stripStress(phoneme) === 'ɜː') return [marked(phoneme, { 'ɜː': beforeR(word) }), ...(ours[i + 1] === 'ɹ' ? [] : ['ɹ'])];
    return [marked(phoneme, r ? SCOTTISH_BEFORE_R : SCOTTISH), ...(silent ? ['ɹ'] : [])];
  }).join(' ');
}

/** All words of a dictionary in another accent. */
export const inAccent = (dict: Dict, read: (word: string, ipa: string) => string | null): Dict =>
  new Map([...dict].flatMap(([word, list]) => {
    const all = [...new Set(list.flatMap((ipa) => read(word, ipa) ?? []))];
    return all.length > 0 ? [[word, all] as const] : [];
  }));
