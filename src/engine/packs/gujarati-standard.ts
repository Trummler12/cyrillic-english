import type { Grapheme, ScriptPack } from '../script-pack.ts';
import { AFTER_I, AFTER_W, ANY_BARE, VOWEL } from './abugida.ts';
import { devanagariHindi } from './devanagari-hindi.ts';

// Gujarati has the letters of Hindi in shapes of its own, and spells English words by the same rules:
// "સ્કૂલ", "રેડિયો", "ફૂટબૉલ". Unicode has them in the same order, so that each is as far from its counterpart.
const DISTANCE = 0x0a80 - 0x0900;

/** What differs: no dots for sounds from abroad, a z that is written ઝ, and a sign made for the a of "bank". */
const OWN: Readonly<Record<string, string>> = { फ़: 'ફ', ज़: 'ઝ', ख़: 'ખ', ऐ: 'ઍ', 'ै': 'ૅ' };
const own = new Map(Object.entries(OWN).map(([hindi, gujarati]) => [hindi.normalize('NFC'), gujarati]));

const toGujarati = (text: string): string => (text.normalize('NFC').match(/.़|./gu) ?? [])
  .map((letter) => own.get(letter) ?? String.fromCodePoint(letter.codePointAt(0)! + DISTANCE)).join('');

/** Only before k and g, or as a part of the vowel, is a nasal a dot: "બૅંક" and "કિંગ", but "ઇન્ડિયા", "સેન્ટર" and "કમ્પ્યુટર". */
const isDot = ({ text, sounds }: Grapheme): boolean => !text.startsWith('ં') || /^[ŋɴ]/.test(sounds);
/** The u after a y is short inside a word, as in "મ્યુઝિક" and "યુનિવર્સિટી", but not at the end: "ન્યૂ". */
const SHORT = ['j u', 'j ʊ'].flatMap((sounds): Grapheme[] => [
  { text: 'યુ', sounds, after: ['start', VOWEL, AFTER_I, AFTER_W], leaves: VOWEL, full: true, notAtEnd: true },
  { text: '્યુ', sounds, after: ANY_BARE, leaves: VOWEL, full: true, notAtEnd: true },
]);

export const gujaratiStandard: ScriptPack = {
  lang: 'gu',
  follows: ['a', 'e', 'i', 'ir', 'i$', 'or'],
  doubled: 'single',
  graphemes: [...SHORT, ...devanagariHindi.graphemes.map((grapheme) => ({ ...grapheme, text: toGujarati(grapheme.text) })).filter(isDot)],
  distinct: true,
};
