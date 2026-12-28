import { isVowel } from '../../src/engine/phonemes.ts';
import { fromWiktionary } from './from-wiktionary.ts';
import { assimilated, reader } from './spelling.ts';
import type { Dictionaries } from './sources.ts';

const at = (pattern: string): RegExp => new RegExp(pattern);
const SINGLE = { б: 'b', в: 'v', г: 'ɡ', д: 'd', з: 'z', к: 'k', л: 'l', м: 'm', н: 'n', п: 'p', р: 'r', с: 's', т: 't', ф: 'f', х: 'x' } as const;

const letters = reader([
  [/стн/, 's n'], [/здн/, 'z n'],
  [/щ/, 'ʃ t'], [/дж/, 'dʒ'], [/дз/, 'dz'], [/ж/, 'ʒ'], [/ч/, 'tʃ'], [/ш/, 'ʃ'], [/ц(?=ˈ?[юя]|ь)/, 'tsʲ'], [/ц/, 'ts'], [/й(?=ˈ?о)/, 'j'], [/й/, 'j'],
  // Consonants are only soft where the letter after them says so.
  ...Object.entries(SINGLE).flatMap(([letter, sound]) => [[at(`${letter}(?=ˈ?[юя]|ь)`), `${sound}ʲ`], [at(letter), sound]] as const),
  [/(?<=[бвгдзклмнпрстфхц]ˈ?)я/, 'a'], [/(?<=[бвгдзклмнпрстфхц]ˈ?)ю/, 'u'], [/я/, 'j a'], [/ю/, 'j u'], [/ь/, ''],
  [/а/, 'a'], [/е/, 'e'], [/и/, 'i'], [/о/, 'o'], [/у/, 'u'], [/ъ/, 'ɤ'], [/ˈ/, 'ˈ'],
]);

/** Forms have a mark for their stress. Vowels without one are a little weaker, which names in other languages do not show. */
function read(form: string): string | null {
  const text = form.normalize('NFD').replaceAll('\u0300', '\u0301').normalize('NFC').toLowerCase().replaceAll(/(.)\u0301/g, 'ˈ$1').replaceAll('ѝ', 'ˈи');
  const phonemes = letters(text);
  return phonemes && assimilated(phonemes, { weak: 'v' });
}

/** Places and people that Wiktionary has no pronunciation for, with their stress. */
const PLACES = Object.fromEntries('тъ́рново ле́вски сре́дец се́рдика несе́бър ба́нско къ́рджали гео́рги'.split(' ').map((form) => [form.replace('\u0301', ''), read(form)!]));

export const bulgarian = (): Promise<Dictionaries> => fromWiktionary({
  language: 'Bulgarian', code: 'bg', letters: /^[а-ъьюяѝ]+$/,
  dialects: { 'bg-bg': (tags) => (tags.length === 0 ? 0.5 : null) },
  changes: [[/\u031f|\u031e|\u0320/g, ''], [/ɫ/g, 'l'], [/ʋ/g, 'v'], [/ɐ/g, 'a'], [/ɔ/g, 'o'], [/ɛ/g, 'e'], [/ʊ/g, 'u']],
  // Wiktionary writes a weak "ъ" like a weak "а", and "у" like "о", so only the stress is taken from it.
  finish: (phonemes, word) => {
    const at = phonemes.split(' ').filter((one) => isVowel(one.replace('ˈ', ''))).findIndex((one) => one.startsWith('ˈ'));
    const vowel = [...word.matchAll(/[аеиоуъюяѝ]/g)][at];
    return (vowel && read(`${word.slice(0, vowel.index + 1)}\u0301${word.slice(vowel.index + 1)}`)) ?? phonemes;
  },
  read,
  // The spelling tells all but the stress, which hardly any script shows. Shorter ones are mostly abbreviations.
  derive: (word) => (word.length > 3 && /[аеиоуъюя]/.test(word) ? [word] : []),
  usual: { в: 'v', с: 's', ѝ: 'i', и: 'i', а: 'a', е: 'e', о: 'o', я: 'j a', във: 'v ɤ f', със: 's ɤ s', ...PLACES },
});
