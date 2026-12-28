import { fromWiktionary } from './from-wiktionary.ts';
import { assimilated, reader, stressedAt } from './spelling.ts';
import type { Dictionaries } from './sources.ts';

const at = (pattern: string): RegExp => new RegExp(pattern);

const letters = reader([
  // Loanwords: "historie", and "pozitivní", where the i softens nothing.
  [/i(?=[aeouáéóů])/, 'ɪ j'], [/t(?=i(?:v|k[aouy]|ck|f|tul|p))/, 't'], [/n(?=i(?:st[re]|za|mál|kot))/, 'n'], [/(?<!^)d(?=i(?:ka|o|a|e|um|us))/, 'd'],
  // An ě softens the consonant before it, and so does an i after d, t and n.
  [/d(?=[iíě])|ď/, 'ɟ'], [/t(?=[iíě])|ť/, 'c'], [/n(?=[iíě])|ň/, 'ɲ'], [/mě/, 'm ɲ ɛ'], [/(?<=[bpvf])ě/, 'j ɛ'], [/ě/, 'ɛ'],
  [/ch/, 'x'], [/dž/, 'dʒ'], [/dz/, 'dz'], [/č/, 'tʃ'], [/c/, 'ts'], [/š/, 'ʃ'], [/ž/, 'ʒ'], [/ř/, 'r̝'], [/x/, 'k s'], [/qu/, 'k v'], [/w/, 'v'], [/n(?=[kg])/, 'ŋ'], [/g/, 'ɡ'],
  [/ou/, 'o w'], [/au/, 'a w'], [/eu/, 'ɛ w'],
  [/á/, 'aː'], [/é/, 'ɛː'], [/[íý]/, 'iː'], [/ó/, 'oː'], [/[úů]/, 'uː'], [/a/, 'a'], [/e/, 'ɛ'], [/[iy]/, 'ɪ'], [/o/, 'o'], [/u/, 'u'],
  ...['b', 'd', 'f', 'h', 'j', 'k', 'l', 'm', 'n', 'p', 'r', 's', 't', 'v', 'z'].map((one) => [at(one), one] as const),
]);

/** The stress is always on the first syllable. */
function read(form: string): string | null {
  // Without a vowel, only an l or r can make a syllable. Others are abbreviations.
  const phonemes = /[aeiouyáéěíóúůýlr]/.test(form) ? letters(form) : null;
  return phonemes && stressedAt(assimilated(phonemes, { weak: 'v', h: 'x' }), 0);
}

const USUAL: Readonly<Record<string, string>> = {
  i: 'ɪ', v: 'f', z: 'z', s: 's', k: 'k', jsem: 's ɛ m', jsi: 's ɪ', jsme: 's m ɛ', jste: 's t ɛ', jsou: 's o w',
};

export const czech = (): Promise<Dictionaries> => fromWiktionary({
  language: 'Czech',
  code: 'cs',
  letters: /^[a-záčďéěíňóřšťúůýž]+$/,
  dialects: { 'cs-cz': (tags) => (tags.length === 0 ? 0.5 : null) },
  changes: [[/ɦ/g, 'h'], [/r\u031d\u030a?|r\u030a?\u031d/g, 'r\u031d'], [/^\[ˈ?ʔ/, '[ˈ']],
  read,
  // "Nemůžeš" is "můžeš" with a "not".
  derive: (word, formsOf) => (word.startsWith('ne') && formsOf(word.slice(2)).length > 0 ? [word] : []),
  usual: USUAL,
});
