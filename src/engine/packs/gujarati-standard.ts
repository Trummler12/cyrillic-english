import type { ScriptPack } from '../script-pack.ts';
import { devanagariHindi } from './devanagari-hindi.ts';

// Gujarati has the letters of Hindi in shapes of its own, and spells English words by the same rules:
// "સ્કૂલ", "ઇંડિયા", "ફૂટબૉલ". Unicode has them in the same order, so that each is as far from its counterpart.
const DISTANCE = 0x0a80 - 0x0900;

/** What differs: no dots for sounds from abroad, a z that is written ઝ, and a sign made for the a of "bank". */
const OWN: Readonly<Record<string, string>> = { फ़: 'ફ', ज़: 'ઝ', ख़: 'ખ', ऐ: 'ઍ', 'ै': 'ૅ' };
const own = new Map(Object.entries(OWN).map(([hindi, gujarati]) => [hindi.normalize('NFC'), gujarati]));

const toGujarati = (text: string): string => (text.normalize('NFC').match(/.़|./gu) ?? [])
  .map((letter) => own.get(letter) ?? String.fromCodePoint(letter.codePointAt(0)! + DISTANCE)).join('');

export const gujaratiStandard: ScriptPack = {
  lang: 'gu',
  graphemes: devanagariHindi.graphemes.map((grapheme) => ({ ...grapheme, text: toGujarati(grapheme.text) })),
  distinct: true,
};
