// Words that several spellings suit equally well. Rounding must not decide between them.
import { describe, expect, it } from 'vitest';
import { packFor } from '../../src/engine/packs/index.ts';
import type { ScriptPack } from '../../src/engine/script-pack.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';
import type { Dialect, ScriptVariant } from '../../src/shared/catalog.ts';

const cases: [ScriptVariant, Dialect, ipa: string, text: string][] = [
  // A j between two vowels begins a syllable, but the one of an English diphthong ends it.
  ['thai-standard', 'es-es', 'm ˈaj o', 'มะโย'], ['thai-standard', 'en-us', 'oʊ h ˈaɪ oʊ', 'โอไฮโอ'], ['thai-standard', 'en-us', 'f ˈaɪ ə ɹ', 'ไฟเออร์'],
  ['lao-standard', 'es-es', 'm a j ˈo ɾ', 'ມະໂຢລ'], ['lao-standard', 'en-us', 'oʊ h ˈaɪ oʊ', 'ໂອໄຮໂອ'],
  ['telugu-standard', 'hr-hr', 's a r a j e v u', 'సారాయెవూ'], ['gurmukhi-standard', 'uk-ua', 'n ˈa z v ɔ j u', 'ਨਾਜ਼ਵੋਯੂ'],
  // Consonants that can begin a syllable together do so.
  ['khmer-standard', 'pl-pl', 'd ˈɔ b r a', 'ដូប្រា'], ['khmer-standard', 'ro-ro', 'a s ˈu p r a', 'អាស៊ូប្រា'],
  // One letter below the other, as for a consonant and a y.
  ['telugu-standard', 'es-es', 'ˈa ɲ o', 'ఆన్యో'], ['kannada-standard', 'it-it', 'm i ʎ ˈo r', 'ಮೀಲ್ಯೋರ್'],
  ['cyrillic-kyrgyz', 'el-gr', 'm a ɾ ˈi a', 'мария'], ['cyrillic-kyrgyz', 'bg-bg', 'i n i ts i a t i v a', 'инициатива'],
  ['cyrillic-russian', 'bg-bg', 'n a ts i o n ˈa l e n', 'национален'],
  ['cyrillic-mongolian', 'fi-fi', 't ˈo u k o k uː t ɑ', 'тоүкокүүта'],
  ['cyrillic-serbian', 'pl-pl', 'a r t ɨ k ˈu w u', 'артикулу'],
  ['armenian-eastern', 'pl-pl', 'i n t ˈɛ r n ɛ t', 'ինտեռնետ'],
  ['kana-katakana', 'id-id', 't ˈo k o h', 'トコッホ'],
];
it.each(cases)('%s, %s: %s => %s', (variant, dialect, ipa, text) => {
  expect(createTransliterator(packFor(variant, dialect))(ipa)?.text).toBe(text);
});

describe('spellings that cost the same', () => {
  // 0.1² + 0.2² + 0.3² gives another sum from the other end.
  const pack = (first: number, second: number): ScriptPack => ({ lang: 'x', graphemes: [
    { text: 'A', sounds: 'p', penalty: 0.1 }, { text: 'B', sounds: 't', penalty: 0.2 }, { text: 'C', sounds: 'k', penalty: 0.3 },
    { text: 'D', sounds: 'p', leaves: 'hard', penalty: 0.3, unusual: first }, { text: 'E', sounds: 't', after: ['hard'], leaves: 'hard', penalty: 0.2 }, { text: 'F', sounds: 'k', after: ['hard'], leaves: 'hard', penalty: 0.1, unusual: second },
  ] });
  const spell = (first = 0, second = 0): string | undefined => createTransliterator(pack(first, second))('p t k')?.text;

  it('are told apart by what is usual', () => {
    expect(spell(1, 0)).toBe('ABC');
    expect(spell(0, 1)).toBe('ABC');
    expect(createTransliterator({ ...pack(0, 0), graphemes: pack(0, 0).graphemes.map((one) => ('ABC'.includes(one.text) ? { ...one, unusual: 1 } : one)) })('p t k')?.text).toBe('DEF');
  });
  it('keep the first one otherwise', () => expect(spell()).toBe('ABC'));
});
