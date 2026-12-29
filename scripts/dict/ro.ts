import { fromWiktionary } from './from-wiktionary.ts';
import { reader, stressedAt } from './spelling.ts';
import type { Dictionaries } from './sources.ts';

const VOWEL = '[aăâeiîou]';
const at = (pattern: string): RegExp => new RegExp(pattern);

const letters = reader([
  // After c and g, an e or i in front of another vowel only says how they sound.
  [/ch(?=[ei])/, 'k'], [/gh(?=[ei])/, 'ɡ'], [/c(?=[ei])/, 'tʃ'], [/g(?=[ei])/, 'dʒ'], [/(?<=[cg])i(?=[aou])/, ''], [/(?<=[cg])e(?=a)/, ''],
  [/ș|ş/, 'ʃ'], [/ț|ţ/, 'ts'], [/j/, 'ʒ'], [/(?<=^e)x(?=[aeiou])/, 'ɡ z'], [/x/, 'k s'], [/n(?=[cgk])(?!n?[cg][ei])/, 'ŋ'], [/qu/, 'k v'], [/[cq]/, 'k'], [/g/, 'ɡ'], [/w/, 'v'], [/ph/, 'f'], [/th/, 't'],
  ...['b', 'd', 'f', 'h', 'k', 'l', 'm', 'n', 'p', 'r', 's', 't', 'v', 'z'].map((one) => [at(one), one] as const),
  // "Copii", "mai", "iarnă", but "familia".
  [/ii$/, 'i'], [/ii(?=l(?:e|or)$)/, 'i i'], [/iu$/, 'j u'], [at(`(?<=${VOWEL})i(?!i)`), 'j'], [/^i(?=[aeou])/, 'j'], [/i(?=[ao]$|al|at)/, 'i'], [/i(?=[aeou])/, 'j'], [at(`(?<=[aeăoiî])u(?!i)`), 'w'],
  [/a/, 'a'], [/ă/, 'ə'], [/[âîy]/, 'ɨ'], [/e/, 'e'], [/i/, 'i'], [/o/, 'o'], [/u/, 'u'],
]);

/** The stress is mostly on the last syllable before a consonant at the end, and on the one before that otherwise. The article does not count. */
function read(form: string): string | null {
  const phonemes = letters(form);
  return phonemes && stressedAt(phonemes, /[^aăâeiîou]$/.test(form) && !/[^aăâeiîou]ul$/.test(form) ? -1 : -2);
}

/** Names that Wiktionary has no pronunciation for, or that subtitles have too rarely. */
const NAMES = 'ungaria ungariei transilvania transilvaniei cluj clujul clujului napoca craiova brăila eminescu bacău galați oradea'.split(' ');

export const romanian = (): Promise<Dictionaries> => fromWiktionary({
  language: 'Romanian', code: 'ro', letters: /^[a-zăâîșțşţ]+$/,
  dialects: { 'ro-ro': (tags) => (tags.length === 0 ? 0.5 : null) },
  // "Oa" and "ea" are written as two vowels, as in "Timișoara", and so is the i at the end, as in "Ploiești".
  changes: [[/(?<=[ʃʒ])e\u032f/g, ''], [/o\u032f/g, 'o'], [/e\u032f/g, 'e'], [/i\u032f/g, 'j'], [/u\u032f/g, 'w'], [/i?ʲ/g, 'i'], [/ɾ/g, 'r'], [/ij$/, 'i']],
  // Some entries write ț and c without the tie, as in "țară" and "nici". In "optsprezece" and "atotștiutor", the two sounds are apart.
  finish: (phonemes, word) => {
    const ends = phonemes.replace(/(?<=i) j$/, '');
    const result = /t[sșş]/.test(word) ? ends : ends.replaceAll('t ʃ', 'tʃ').replaceAll('d ʒ', 'dʒ');
    return /[țţ]/.test(word) ? result.replaceAll('t s', 'ts') : result;
  },
  read,
  // Hardly any other language has these letters, so that the word is Romanian and the spelling tells how it sounds.
  derive: (word) => (/[ăâîșțşţ]/.test(word) && /[aăâeiîou]/.test(word) && word.length > 2 ? [word] : []),
  // Many texts have the letters with the wrong hook.
  alike: (word) => word.replaceAll('ș', 'ş').replaceAll('ț', 'ţ'),
  usual: {
    ...Object.fromEntries(NAMES.map((name) => [name, read(name)!])),
    // In front of a hyphen, as in "într-un" and "s-a".
    într: 'ɨ n t r', dintr: 'd i n t r', printr: 'p r i n t r', s: 's',
    sibiu: 's i b ˈi w', copii: 'k o p ˈi', este: 'j ˈe s t e', e: 'j e', eu: 'j e w', el: 'j e l', ea: 'j a', ei: 'j e j', ele: 'j ˈe l e', eram: 'j e r ˈa m', era: 'j e r ˈa', erau: 'j e r ˈa w',
  },
});
