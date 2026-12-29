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

/** Every letter has one sound, but for an i that closes a syllable ("Heikki"). The stress is always on the first one. */
function read(form: string): string | null {
  const phonemes = letters(form);
  return phonemes && stressedAt(lengthened(phonemes).replaceAll(/(?<=(?:^| )[ɑeouyæø] )i(?= |$)/g, 'j'), 0);
}

/** Names that subtitles have too rarely, with the forms that texts about them need. */
const NAMES = `jyväskylä jyväskylän jyväskylässä hämeenlinna hämeenlinnan turku turun turussa turusta turkuun turkulainen turkulaiset tampere tampereen tampereella tampereelle tampereelta espoo espoon espoossa vantaa vantaan
vantaalla oulun oulussa sibelius sibeliuksen porvoo porvoon kuopio kuopion kuopiossa rovaniemi rovaniemen`;
/** Endings that words are joined with. Without them, the "ssa" of "Pariisissa" is the abbreviation "SSA". */
const ENDINGS = 'ssa ssä sta stä lla llä lta ltä lle';

export const finnish = (): Promise<Dictionaries> => fromWiktionary({
  language: 'Finnish', code: 'fi', letters: /^[a-zäöåšž]+$/,
  dialects: { 'fi-fi': (tags) => (tags.length === 0 ? 0.5 : null) },
  changes: [[/([uyi])o̯/g, '$1o']],
  read,
  // The sound of "ng" is long, but no script has a long one. Written twice, it is "ケングンガット" for "kengät".
  finish: (phonemes) => phonemes.replaceAll('ŋː', 'ŋ ɡ'),
  // No other language nearby has as many words with these letters.
  derive: (word) => (/[äö]/.test(word) ? [word] : []),
  usual: Object.fromEntries(`${NAMES} ${ENDINGS}`.split(/\s+/).map((word) => [word, read(word)!])),
  rulesFirst: true,
});
