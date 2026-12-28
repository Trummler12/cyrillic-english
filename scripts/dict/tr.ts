import { fromWiktionary } from './from-wiktionary.ts';
import { lengthened } from './convert.ts';
import { reader, stressedAt } from './spelling.ts';
import type { Dictionaries } from './sources.ts';

const VOWELS = [['a', 'a'], ['ı', 'ɯ'], ['o', 'o'], ['u', 'u'], ['e', 'e'], ['i', 'i'], ['ö', 'ø'], ['ü', 'y']] as const;
const LONG: Readonly<Record<string, string>> = { ø: 'øː', y: 'yː', ɯ: 'ɯː' };

const letters = reader([
  // A "ğ" makes the vowel before it longer, is a j between front vowels, and else silent.
  ...VOWELS.map(([letter, sound]) => [new RegExp(`${letter}ğ(?![aeıioöuü])`), sound === 'e' ? 'e j' : LONG[sound] ?? `${sound}ː`] as const),
  [/(?<=[eiöü])ğ(?=[eiöü])/, 'j'], [/ğ/, ''],
  ...VOWELS.map(([letter, sound]) => [new RegExp(letter), sound] as const), [/â/, 'aː'], [/î/, 'iː'], [/û/, 'uː'],
  [/c/, 'dʒ'], [/ç/, 'tʃ'], [/ş/, 'ʃ'], [/j/, 'ʒ'], [/y/, 'j'], [/r/, 'ɾ'], [/g/, 'ɡ'], [/w/, 'v'], [/x/, 'k s'], [/q/, 'k'],
  ...['b', 'd', 'f', 'h', 'k', 'l', 'm', 'n', 'p', 's', 't', 'v', 'z'].map((one) => [new RegExp(one), one] as const),
]);

/** The stress is mostly on the last syllable. */
function read(form: string): string | null {
  const phonemes = letters(form.replaceAll('i̇', 'i'));
  return phonemes && stressedAt(lengthened(phonemes), -1);
}

/** One more ending than the tables of Wiktionary have, as in "benim-le" and "yaptığı-nı", or the short words for "is" and "am". */
const ENDING = /(?:[ns]?[ıiuü]n?|y?[ae]|n[ae]|y?l[ae]|[dt][ae]n?|nd[ae]n?|n[ıiuü]n|l[ae]r|[dt][ıiuü]r|y?[ıiuü][mz]|s[ıiuü]n|ki|k[ıiuü])$/;

export const turkish = (): Promise<Dictionaries> => fromWiktionary({
  language: 'Turkish', code: 'tr', letters: /^[a-zçğıöşüâîû]+$/,
  dialects: { 'tr-tr': (tags) => (tags.length === 0 || tags.join() === 'standard' ? 0.5 : null) },
  // K and g are said further ahead next to some vowels, which speakers do not hear as other sounds.
  changes: [[/cʰ?/g, 'k'], [/ɟ/g, 'ɡ'], [/ɑ/g, 'a'], [/r/g, 'ɾ']],
  read,
  derive: (word, formsOf) => {
    // "Can" is an ending too: "olabilir" from "olmak".
    const able = /^(.{2,}?)y?([ae])bil/.exec(word);
    if (able && formsOf(`${able[1]}m${able[2]}k`).length > 0) return [word];
    const base = word.replace(ENDING, '');
    return base !== word && base.length > 2 && word.length > 5 && [base, word.slice(0, -1), word.slice(0, -2)].some((one) => one.length > 3 && formsOf(one).length > 0) ? [word] : [];
  },
  rulesFirst: true,
  readsNames: true,
});
