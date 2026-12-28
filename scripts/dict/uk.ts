import { fromWiktionary } from './from-wiktionary.ts';
import { assimilated, reader } from './spelling.ts';
import type { Dictionaries } from './sources.ts';

const at = (pattern: string): RegExp => new RegExp(pattern);
/** Letters that make the consonant before them soft, which the lips never are. */
const SOFT = 'ˈ?[іяюєь]';
/** Soft consonants pass it on to those before them that are said in the same place. */
const SOFTENS = `${SOFT}|[дтзсцлн]${SOFT}`;
const VOWEL = '[аеєиіїоуюя]';

const letters = reader([
  [/ться$/, 'tsʲ tsʲ a'], [/шся$/, 'sʲ sʲ a'], [/стськ/, 'sʲ k'], [/тськ/, 'tsʲ k'],
  ...([['д', 'd'], ['т', 't'], ['з', 'z'], ['с', 's'], ['ц', 'ts'], ['н', 'n']] as const).flatMap(([letter, sound]) => [
    [at(`${letter}(?=${letter === 'д' ? '(?!з|ж)(?:' : '(?:'}${SOFTENS}))`), `${sound}ʲ`], ...(letter === 'д' ? [[/дз/, 'dz'], [/дж/, 'dʒ']] as const : []), [at(letter), sound],
  ] as const),
  [at(`л(?=${SOFT}|л${SOFT})`), 'lʲ'], [/л/, 'l'], [at(`р(?=${SOFT})`), 'rʲ'], [/р/, 'r'],
  // At the end of a syllable it is nearly a vowel.
  [at(`в(?=ˈ?${VOWEL}|['’])`), 'v'], [/в/, 'w'],
  [/щ/, 'ʃ tʃ'], [/ч/, 'tʃ'], [/ш/, 'ʃ'], [/ж/, 'ʒ'], [/г/, 'h'], [/ґ/, 'ɡ'], [/б/, 'b'], [/п/, 'p'], [/к/, 'k'], [/м/, 'm'], [/ф/, 'f'], [/х/, 'x'], [/й/, 'j'],
  // The soft ones have a j of their own at the beginning of a syllable.
  ...([['я', 'a'], ['ю', 'u'], ['є', 'ɛ']] as const).flatMap(([letter, sound]) => [[at(`(?<=[дтзсцлнр]ˈ?)${letter}`), sound], [at(letter), `j ${sound}`]] as const),
  [/ї/, 'j i'], [/ьˈо/, 'ˈ ɔ'], [/ь(?=ˈ?о)/, ''], [/а/, 'a'], [/е/, 'ɛ'], [/и/, 'ɪ'], [/і/, 'i'], [/о/, 'ɔ'], [/у/, 'u'], [/[ь'’]/, ''], [/ˈ/, 'ˈ'],
]);

/** The spelling tells everything but the stress. Vowels without one hardly change, and Wiktionary shows even that, unlike other sources. */
function read(form: string): string | null {
  const phonemes = letters(form.normalize('NFC').toLowerCase().replaceAll(/(.)\u0301/g, 'ˈ$1'));
  if (!phonemes) return null;
  // Voiceless consonants become voiced before a voiced one, but not the other way round.
  return assimilated(phonemes, { weak: 'v b d z dz dʒ ʒ ɡ', final: false });
}

export const ukrainian = (): Promise<Dictionaries> => fromWiktionary({
  language: 'Ukrainian',
  code: 'uk',
  letters: /^[а-щьюяєіїґ']+$/,
  dialects: { 'uk-ua': (tags) => (tags.length === 0 || tags.join() === 'Standard Ukrainian' ? 0.5 : null) },
  changes: [[/ʋ/g, 'v'], [/ʍ/g, 'w'], [/ɐ/g, 'a'], [/ʊ/g, 'u'], [/ɦ/g, 'h'], [/([bpmvfkɡxh])ʲ/g, '$1']],
  // All forms of all words. They make a fifth of a page, and Ukrainian subtitles are too few to have them.
  also: /^/,
  // The j of "-ий" is hardly heard and in no name: "Зеленський" is "ზელენსკი".
  finish: (phonemes, word) => (/[иі]й$/.test(word) ? phonemes.replace(/(?<=[ɪi]) j$/, '') : phonemes),
  read,
  rulesFirst: true,
  readsNames: true,
  // Names that the word list has too rarely.
  usual: { київ: 'k ˈɪ j i w', дніпро: 'dʲ nʲ i p r ˈɔ', зеленський: 'z ɛ l ˈɛ nʲ sʲ k ɪ', щука: 'ʃ tʃ ˈu k a', львові: 'lʲ v ˈɔ v i', львова: 'lʲ v ˈɔ v a' },
});
