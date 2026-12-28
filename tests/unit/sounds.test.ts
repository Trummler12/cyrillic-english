// Sounds that neither English nor German has.
import { expect, it } from 'vitest';
import { packFor } from '../../src/engine/packs/index.ts';
import { isPhoneme } from '../../src/engine/phonemes.ts';
import { toSegments } from '../../src/engine/phonetics.ts';
import { createTransliterator } from '../../src/engine/transliterate.ts';
import type { ScriptVariant } from '../../src/shared/catalog.ts';

const spell = (variant: ScriptVariant, ipa: string): string => createTransliterator(packFor(variant, 'de-de'))(ipa)!.text;
const segments = (ipa: string): string => toSegments(ipa.split(' ')).map(({ sound }) => sound).join(' ');

it('knows long consonants, soft ones and vowels through the nose', () => {
  expect(['tː', 'tsː', 'nʲ', 'ɔ̃', 'ɔ̃'.normalize('NFD'), 'ç', 'ɐ̃w̃'].filter((one) => !isPhoneme(one))).toEqual([]);
  expect(isPhoneme('qː')).toBe(false);
});

it.each([
  // Long consonants begin twice, and soften only at the end.
  ['p ˈi tsː a', 'p i t͡ s t͡ s a'],
  ['nʲː ˈa', 'n n ʲ a'],
  // A soft consonant glides into any vowel but i, and keeps a sound of its own before none.
  ['nʲ ˈa', 'n ʲ a'], ['nʲ ˈi', 'n i'], ['d ˈe nʲ', 'd e ɲ'], ['kʲ', 'k'],
  ['s e ɲ ˈo ɾ', 's e n ʝ o ɾ'], ['k ˈɔ ɲ', 'k ɔ ɲ'],
  ['b ˈɔ̃', 'b ɔ ɴ'], ['n ˈɐ̃w̃', 'n ɐ w ɴ'],
])('%s has the sounds %s', (ipa, expected) => expect(segments(ipa)).toBe(expected));

it.each<[string, Partial<Record<ScriptVariant, string>>]>([
  ['p ˈi tsː a', { 'cyrillic-russian': 'пицца', 'cyrillic-bulgarian': 'пица', 'greek-modern': 'πίτσα', 'kana-katakana': 'ピッツァ', 'devanagari-hindi': 'पीट्सा', 'georgian-mkhedruli': 'პიცა', 'hangul-korean': '피차' }],
  ['m ˈa mː a', { 'cyrillic-russian': 'мамма', 'cyrillic-serbian': 'мама', 'greek-modern': 'μάμα', 'kana-katakana': 'マンマ', 'hangul-korean': '맘마', 'thai-standard': 'มะมะ' }],
  ['b ˈɛ lː a', { 'cyrillic-ukrainian': 'белла', 'kana-katakana': 'ベッラ', 'hangul-korean': '벨라' }],
  ['b ˈɔ̃', { 'cyrillic-russian': 'бон', 'cyrillic-kazakh': 'боң', 'kana-katakana': 'ボン', 'devanagari-hindi': 'बॉं', 'bengali-standard': 'বঁ', 'telugu-standard': 'బాం', 'hangul-korean': '봉' }],
  ['nʲ ˈɛ t', { 'cyrillic-russian': 'нет', 'cyrillic-bulgarian': 'нет', 'cyrillic-ukrainian': 'нєт', 'cyrillic-kazakh': 'нет', 'cyrillic-serbian': 'нет' }],
  ['tʲ ˈo tʲ', { 'cyrillic-russian': 'тёть', 'cyrillic-ukrainian': 'тьоть', 'cyrillic-bulgarian': 'тьот' }],
  ['k ˈɔ ɲ', { 'cyrillic-russian': 'конь', 'cyrillic-serbian': 'коњ', 'cyrillic-bulgarian': 'кон' }],
  ['j ˈɯ l m a z', { 'cyrillic-russian': 'йылмаз', 'cyrillic-serbian': 'јилмаз', 'armenian-eastern': 'յըլմազ' }],
])('spells %s', (ipa, expected) => {
  const variants = Object.keys(expected) as ScriptVariant[];
  expect(Object.fromEntries(variants.map((variant) => [variant, spell(variant, ipa)]))).toEqual(expected);
});
