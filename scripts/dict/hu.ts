import { fromWiktionary } from './from-wiktionary.ts';
import { assimilated, reader, stressedAt } from './spelling.ts';
import type { Dictionaries } from './sources.ts';

const at = (pattern: string): RegExp => new RegExp(pattern);
/** Consonants of several letters. A long one repeats only the first: "ssz" is a long "sz". */
const SEVERAL: readonly (readonly [string, string])[] = [['cs', 'tʃ'], ['dzs', 'dʒ'], ['dz', 'dz'], ['gy', 'ɟ'], ['ly', 'j'], ['ny', 'ɲ'], ['sz', 's'], ['ty', 'c'], ['zs', 'ʒ']];

const letters = reader([
  ...SEVERAL.map(([text, sound]) => [at(text[0]! + text), `${sound} ${sound}`] as const), ...SEVERAL.map(([text, sound]) => [at(text), sound] as const),
  [/á/, 'aː'], [/é/, 'eː'], [/í/, 'iː'], [/ó/, 'oː'], [/ő/, 'øː'], [/ú/, 'uː'], [/ű/, 'yː'], [/ö/, 'ø'], [/ü/, 'y'], [/a/, 'ɑ'], [/e/, 'ɛ'], [/i|y$/, 'i'], [/o/, 'o'], [/u/, 'u'],
  [/ch/, 'h'], [/c/, 'ts'], [/s/, 'ʃ'], [/w/, 'v'], [/x/, 'k s'], [/qu/, 'k v'], [/n(?=[kg](?!y))/, 'ŋ'], [/g/, 'ɡ'],
  ...['b', 'd', 'f', 'h', 'j', 'k', 'l', 'm', 'n', 'p', 'r', 't', 'v', 'z'].map((one) => [at(one), one] as const),
]);

/** A j melts with some consonants before it, and is heard after an i in front of another vowel. */
const JOINED: readonly (readonly [RegExp, string])[] = [
  [/(?<=^| )(?:d|ɟ) j(?= |$)/g, 'ɟ ɟ'], [/(?<=^| )(?:t|c) j(?= |$)/g, 'c c'], [/(?<=^| )[nɲ] j(?= |$)/g, 'ɲ ɲ'], [/(?<=^| )l j(?= |$)/g, 'j j'], [/(?<=[ɑaː] )(?=i )/g, 'j '], [/(?<=^| )i (?=[aɑɛeoøuy])/g, 'i j '],
];

/** The stress is always on the first syllable. */
function read(form: string): string | null {
  // An abbreviation is spelled out.
  const plain = /[aeiouáéíóöőúüű]/.test(form) ? letters(form) : null;
  const phonemes = plain && JOINED.reduce((text, [from, to]) => text.replace(from, to), plain);
  return phonemes && stressedAt(assimilated(phonemes, { weak: 'v', final: false }), 0);
}

export const hungarian = (): Promise<Dictionaries> => fromWiktionary({
  language: 'Hungarian',
  code: 'hu',
  letters: /^[a-záéíóöőúüű]+$/,
  dialects: { 'hu-hu': (tags) => (tags.length === 0 ? 0.5 : null) },
  // The short "a" is said between "a" and "o". Other scripts all write it as their a: "мадьяр", "マジャル".
  changes: [[/ɒ/g, 'ɑ'], [/ɦ/g, 'h'], [/ʝ/g, 'j']],
  read,
  // No other language has these two letters.
  derive: (word) => (/[őű]/.test(word) ? [word] : []),
  usual: {
    // The long consonant is only heard before a vowel.
    egy: 'ˈɛ ɟ',
    // Names that are rare in the subtitles the word list is from.
    győr: 'ɟ øː r', debrecen: 'd ˈɛ b r ɛ ts ɛ n', pécs: 'p eː tʃ', tisza: 't ˈi s ɑ', balaton: 'b ˈɑ l ɑ t o n', petőfi: 'p ˈɛ t øː f i', bartók: 'b ˈɑ r t oː k', orbán: 'ˈo r b aː n', buda: 'b ˈu d ɑ', óbuda: 'ˈoː b u d ɑ',
    mr: 'm ˈi s t ɛ r', mrs: 'm ˈi s i s', miss: 'm i s', oh: 'o', ah: 'ɑ', halló: 'h ˈɑ lː oː', tag: 't ɑ ɡ',
  },
});
