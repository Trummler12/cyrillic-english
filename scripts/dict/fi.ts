import { fromWiktionary } from './from-wiktionary.ts';
import { lengthened } from './convert.ts';
import { reader, stressedAt } from './spelling.ts';
import type { Dictionaries } from './sources.ts';

const VOWELS = [['a', 'ɑ'], ['e', 'e'], ['i', 'i'], ['o', 'o'], ['u', 'u'], ['y', 'y'], ['ä', 'æ'], ['ö', 'ø']] as const;

const letters = reader([
  ...VOWELS.map(([letter, sound]) => [new RegExp(letter + letter), `${sound}ː`] as const), ...VOWELS.map(([letter, sound]) => [new RegExp(letter), sound] as const),
  [/ng/, 'ŋː'], [/n(?=k)/, 'ŋ'], [/n(?=p)/, 'm'], [/š|sh/, 'ʃ'], [/ž/, 'ʒ'], [/å/, 'oː'], [/c/, 'k'], [/g/, 'ɡ'], [/w/, 'v'], [/x/, 'k s'], [/z/, 'ts'],
  ...['b', 'd', 'f', 'h', 'j', 'k', 'l', 'm', 'n', 'p', 'r', 's', 't', 'v'].map((one) => [new RegExp(one), one] as const),
]);

/** Every letter has one sound, and the stress is always on the first syllable. */
function read(form: string): string | null {
  const phonemes = letters(form);
  return phonemes && stressedAt(lengthened(phonemes), 0);
}

export const finnish = (): Promise<Dictionaries> => fromWiktionary({
  language: 'Finnish', code: 'fi', letters: /^[a-zäöåšž]+$/,
  dialects: { 'fi-fi': (tags) => (tags.length === 0 ? 0.5 : null) },
  changes: [[/([uyi])o̯/g, '$1o']],
  read,
  rulesFirst: true,
});
