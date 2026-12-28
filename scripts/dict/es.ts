import { fromWiktionary } from './from-wiktionary.ts';
import { reader } from './spelling.ts';
import type { Dictionaries } from './sources.ts';

const FRONT = '(?=ˈ?[ei])';
const VOWEL = '(?=ˈ?[aeiou])';
const at = (pattern: string): RegExp => new RegExp(pattern);

const letters = reader([
  [/ch/, 'tʃ'], [/ll/, 'j'], [/rr/, 'r'], [/^r|(?<=[nls])r/, 'r'], [/r/, 'ɾ'],
  [at(`cc${FRONT}`), 'k θ'], [at(`sc${FRONT}`), 's θ'], [at(`c${FRONT}|z`), 'θ'], [/qu|c|k/, 'k'],
  [at(`gu${FRONT}`), 'ɡ'], [at(`g${FRONT}|j`), 'x'], [/gü/, 'ɡ w'], [/g/, 'ɡ'], [/^x/, 's'], [/x/, 'k s'], [/[bv]/, 'b'],
  [/^hu(?=ˈ?[aeio])/, 'w'], [/^hi(?=ˈe)/, 'j'], [/h/, ''], [/ñ/, 'ɲ'],
  ...['d', 'f', 'l', 'm', 'n', 'p', 's', 't'].map((one) => [at(one), one] as const),
  [at(`y${VOWEL}`), 'j'], [at(`(?<=[aeou])[iy]|(?<!ˈ)i${VOWEL}`), 'j'], [/y/, 'i'],
  [at(`(?<=[aeo])u|(?<!ˈ)u${VOWEL}`), 'w'], [/ü/, 'w'],
  ...['a', 'e', 'i', 'o', 'u'].map((one) => [at(one), one] as const), [/ˈ/, 'ˈ'],
]);

const ACCENTS: Readonly<Record<string, string>> = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u' };
/** The vowels of a syllable: only one of two next to each other is a full one if the other is an i or u. */
const SYLLABLE = /[iuü]?[aeo][iuy](?![aeo])|[iuü]?[aeo]|[iuü]?[iu]|y$/g;

/** The spelling always tells where the stress is: at the mark, or else by the last letter. */
function read(form: string): string | null {
  const accented = form.replace(/[áéíóú]/, (vowel) => `ˈ${ACCENTS[vowel]!}`);
  if (accented !== form) return letters(accented);
  // The u of "guerra" and "que" is not heard.
  const vowels = [...form.replaceAll(/(?<=[qg])u(?=[ei])/g, '-').matchAll(SYLLABLE)];
  const syllable = vowels.at(/[aeiouns]$/.test(form) ? -2 : -1) ?? vowels[0];
  if (!syllable) return null;
  const full = syllable.index + Math.max(0, syllable[0].search(/[aeo]/) >= 0 ? syllable[0].search(/[aeo]/) : syllable[0].length - 1);
  return letters(`${form.slice(0, full)}ˈ${form.slice(full)}`);
}

/** Wiktionary writes stops as they come out in fast speech: "eɡˈsamen". Most scripts would show what nobody means. */
function finish(phonemes: string, word: string, dialect: string): string {
  let result = (/nm/.test(word) ? phonemes.replaceAll('mː', 'n m') : phonemes).replaceAll('ː', '').replaceAll(/ɡ (?=[tsθ])/g, 'k ');
  if (/cn/.test(word)) result = result.replaceAll('ɡ n', 'k n');
  if (/p[tcs]/.test(word)) result = result.replaceAll(/b (?=[tsθ])/g, 'p ');
  if (/t[mb]/.test(word)) result = result.replaceAll(/d (?=[mb])/g, 't ');
  return dialect === 'es-419' ? result.replaceAll('s θ', 's').replaceAll('θ', 's') : result;
}

const USUAL: Readonly<Record<string, string>> = {
  madrid: 'm a d ɾ ˈi d', muy: 'm ˈu j',
  no: 'n ˈo', pie: 'p j ˈe', linea: 'l ˈi n e a', libertad: 'l i b e ɾ t ˈa d', verdad: 'b e ɾ d ˈa d', usted: 'u s t ˈe d', inteligente: 'i n t e l i x ˈe n t e', marine: 'm a ɾ ˈi n e', senior: 's ˈe n j o ɾ', prime: 'p ɾ ˈi m e', dr: 'd o k t ˈo ɾ',
};

export const spanish = (): Promise<Dictionaries> => fromWiktionary({
  language: 'Spanish',
  code: 'es',
  letters: /^[a-záéíóúüñ]+$/,
  dialects: {
    'es-es': (tags, ipa) => (tags.length > 0 ? 3 : /[ʎʃʒ]/.test(ipa) ? 2 : /θ/.test(ipa) ? 0 : 0.5),
    'es-419': (tags, ipa) => (tags.length > 0 ? 3 : /θ/.test(ipa) ? 4 : /[ʎʃʒ]/.test(ipa) ? 2 : 0.5),
  },
  changes: [[/ɟ\u0361?ʝ/g, 'ʝ'], [/w\u031d/g, 'w'], [/β/g, 'b'], [/ð/g, 'd'], [/ɣ/g, 'ɡ'], [/z/g, 's'], [/ŋ/g, 'n'], [/(?<=[aeo][\u0303]?)u/g, 'w'], [/(?<=[aeou])i/g, 'j'], [/\u0303/g, '']],
  finish,
  read,
  usual: USUAL,
});
