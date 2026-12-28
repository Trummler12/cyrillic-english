import { fromWiktionary } from './from-wiktionary.ts';
import { assimilated, reader, stressedAt } from './spelling.ts';
import type { Dictionaries } from './sources.ts';

const at = (pattern: string): RegExp => new RegExp(pattern);
const VOWEL = '(?=[aeiouyąęó])';

const letters = reader([
  // An i before a vowel only softens the consonant before it.
  [at(`dzi${VOWEL}|dź`), 'dʑ'], [/dz(?=i)/, 'dʑ'], [/dż/, 'dʐ'], [/dz/, 'dz'], [at(`ci${VOWEL}|ć`), 'tɕ'], [/c(?=i)/, 'tɕ'], [at(`si${VOWEL}|ś`), 'ɕ'], [/s(?=i)/, 'ɕ'],
  [at(`zi${VOWEL}|ź`), 'ʑ'], [/z(?=i)/, 'ʑ'], [at(`ni${VOWEL}|ń`), 'ɲ'], [/n(?=i)/, 'ɲ'], [/ch|h/, 'x'], [/cz/, 'tʂ'], [/sz/, 'ʂ'], [/(?<=[ptk]|ch)rz/, 'ʂ'], [/(?<=ma)rz(?=n)/, 'r z'], [/rz|ż/, 'ʐ'],
  // The nasal vowels end in the consonant that suits the next one.
  [/ą(?=[pb])/, 'ɔ m'], [/ą(?=dź|dzi|ci|ć)/, 'ɔ ɲ'], [/ą(?=[tdc](?!h))/, 'ɔ n'], [/ą(?=[kg])/, 'ɔ ŋ'], [/ą(?=[lł])/, 'ɔ'], [/ą/, 'ɔ̃'],
  [/ę(?=[pb])/, 'ɛ m'], [/ę(?=dź|dzi|ci|ć)/, 'ɛ ɲ'], [/ę(?=[tdc](?!h))/, 'ɛ n'], [/ę(?=[kg])/, 'ɛ ŋ'], [/ę(?=[lł]|$)/, 'ɛ'], [/ę/, 'ɛ̃'],
  [/(?<=[ae])u/, 'w'], [at(`i${VOWEL}`), 'j'], [/i/, 'i'], [/y/, 'ɨ'], [/a/, 'a'], [/e/, 'ɛ'], [/o/, 'ɔ'], [/[uó]/, 'u'],
  [/n(?=[kg])/, 'ŋ'], [/ł/, 'w'], [/[wv]/, 'v'], [/c/, 'ts'], [/g/, 'ɡ'], [/x/, 'k s'], [/q/, 'k'],
  ...['b', 'd', 'f', 'j', 'k', 'l', 'm', 'n', 'p', 'r', 's', 't', 'z'].map((one) => [at(one), one] as const), [/ˈ/, 'ˈ'],
]);

/** The stress is on the last syllable but one. */
function read(form: string): string | null {
  // An abbreviation is spelled out.
  const phonemes = /[aeiouyąęó]/.test(form) ? letters(form) : null;
  // "Bym" and "byśmy" do not count, so that the stress is one or two syllables further ahead.
  const extra = /(?:ł|l[aioy]?|ła|ło|ły)by(?:m|ś|śmy|ście)?$/.test(form) ? (/by(?:śmy|ście)$/.test(form) ? 2 : 1) : /[lł][iy](?:śmy|ście)$/.test(form) ? 1 : 0;
  return phonemes && stressedAt(assimilated(phonemes, { weak: 'v', follows: 'v ʐ' }), -2 - extra);
}

const USUAL: Readonly<Record<string, string>> = {
  // Short words, of which some are mere consonants: "w" and "z" are said together with the next word.
  i: 'i', a: 'a', o: 'ɔ', u: 'u', w: 'v', z: 'z',
  ale: 'ˈa l ɛ', pas: 'p a s', menu: 'm ˈɛ n u', won: 'v ɔ n', dr: 'd ˈɔ k t ɔ r', nr: 'n ˈu m ɛ r', band: 'b ɛ n t', chat: 'tʂ a t', psi: 'p ɕ i', gros: 'ɡ r ɔ s', cis: 'tɕ i s', drze: 'd ʐ ɛ',
  // Names that the word list has too rarely.
  wrocław: 'v r ˈɔ ts w a f', tatry: 't ˈa t r ɨ', chopin: 'ʂ ˈɔ p ɛ n', mickiewicz: 'm i ts k j ˈɛ v i tʂ', szczecin: 'ʂ tʂ ˈɛ tɕ i n', sopot: 's ˈɔ p ɔ t',
};

export const polish = (): Promise<Dictionaries> => fromWiktionary({
  language: 'Polish',
  code: 'pl',
  letters: /^[a-ząćęłńóśźż]+$/,
  dialects: { 'pl-pl': (tags, ipa) => (tags.length === 0 || tags.join() === 'normal speech' ? (/ɛw\u0303[/\]]?$/.test(ipa) ? 0.7 : 0.5) : null) },
  changes: [[/ɔ\.?w\u0303/g, 'ɔ\u0303'], [/ɛ\.?w\u0303/g, 'ɛ\u0303'], [/ɘ/g, 'ɨ'], [/kʲ(?=[iɛ])/g, 'kj'], [/ɡʲ(?=[iɛ])/g, 'ɡj']],
  read,
  usual: USUAL,
});
