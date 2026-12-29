import { expect, it } from 'vitest';
import { withWritten } from '../../scripts/dict/written.ts';
import { packFor } from '../../src/engine/packs/index.ts';
import { formatIpa } from '../../src/engine/phonemes.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';
import { onlyStressDiffers } from '../../src/lang/dictionary.ts';
import type { Dialect, ScriptVariant } from '../../src/shared/catalog.ts';
import { speakerOf } from './speaker.ts';

const spell = (variant: ScriptVariant, dialect: Dialect, ipa: string): string => createTransliterator(packFor(variant, dialect))(ipa)!.text;

it.each<[Dialect, string, string]>([
  ['en-us', 'american season cyrillic nation university', 'ə/amˈɛɹə/ikə/an sˈiːzə/on sə/iɹˈɪlɪk nˈeɪʃə/on jˌuːnə/ivˈɜːɹsə/iti'],
  // No letter stands for the one of "little". That of "later" is there because of an r, which only Americans say.
  ['en-us', 'little later', 'lˈɪtəl lˈeɪtə/eɹ'],
  ['en-gb', 'little later season', 'lˈɪtəl lˈeɪtə sˈiːzə/on'],
  // The i of "equation" is there for the sound before it, and "ou" is an u, as in "Plymouth".
  ['en-us', 'equation delicious religious labour', 'ɪkwˈeɪʒə/on dɪlˈɪʃə/us ɹɪlˈɪdʒə/us lˈeɪbə/oɹ'],
  ['en-gb', 'religious dartmouth', 'ɹɪlˈɪdʒə/us dˈɑːtmə/uθ'],
  ['ru-ru', 'однако москва меня', 'a/odnˈaka/o ma/oskvˈa mʲi/enʲˈa'],
  ['ca-es', 'poder gràcies', 'pu/odˈe ɡɾˈasiə/es'],
])('the dictionary of %s has the letters of weak vowels: %s', (dialect, words, expected) => {
  expect(speakerOf(dialect).written(words)).toBe(expected);
});

it('are found from nothing but the words and their sounds', () => {
  const dict = new Map([['aba', ['ˈa b ə']], ['abe', ['ˈa b ə']], ['bado', ['b ˈa d ə']], ['abed', ['ə b ˈe d']], ['dab', ['d ˈa b']], ['deb', ['d ˈe b']], ['bob', ['b ˈo b']]]);
  expect(Object.fromEntries([...withWritten(dict, { ə: '' })].map(([word, [ipa]]) => [word, ipa]))).toMatchObject({ aba: 'ˈa b ə/a', abe: 'ˈa b ə/e', bado: 'b ˈa d ə/o', abed: 'ə/a b ˈe d', dab: 'd ˈa b' });
});

it.each<[ScriptVariant, string]>([
  ['cyrillic-russian', 'сирилик сизон'], ['cyrillic-serbian', 'сирилик сизон'], ['georgian-mkhedruli', 'სირილიკ სიზონ'],
  // The ъ is a letter for the schwa itself, but names have an и for an i.
  ['cyrillic-bulgarian', 'сирилик сизън'],
])('are followed by %s where names do so', (variant, expected) => {
  expect(speakerOf('en-us').spell(variant, 'cyrillic season')).toBe(expected);
});

it('are followed by every script if the vowel has a sound of its own', () => {
  for (const [variant, expected] of [['cyrillic-serbian', 'москва'], ['kana-katakana', 'モスクヴァ'], ['cyrillic-kazakh', 'москва']] as const) {
    expect(spell(variant, 'ru-ru', 'm a/o s k v ˈa')).toBe(expected);
  }
});

it('are neither shown nor taken for another reading', () => {
  expect(formatIpa('s ˈiː z ə/o n')).toBe('/sˈiːzən/');
  expect(onlyStressDiffers(['z ˈa m a/o k', 'z a m ˈo k'])).toBeNull();
  expect(onlyStressDiffers(['d ˈa m a/e', 'd a m ˈa'])).toEqual(['d ˈa m a/e', 'd a m ˈa']);
});

it('one e or o of a language is as good as another', () => {
  const match = (dialect: Dialect, ipa: string): number => createTransliterator(packFor('cyrillic-serbian', dialect))(ipa)!.match;
  expect(match('es-es', 'm ˈe s a')).toBeCloseTo(match('pl-pl', 'm ˈɛ s a'), 5);
  // Italian has both, so that the difference counts.
  expect(match('it-it', 'm ˈe s a')).toBeLessThan(match('it-it', 'm ˈɛ s a') - 0.02);
});
