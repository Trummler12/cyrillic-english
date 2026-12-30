import type { ScriptPack } from '../script-pack.ts';
import { teluguStandard } from './telugu-standard.ts';

// Kannada and Telugu were one script until a few hundred years ago. They have the same letters in slightly different
// shapes, and spell English words by the same rules: "ಕಂಪ್ಯೂಟರ್", "ಬ್ಯಾಂಕ್", "ಫುಟ್‌ಬಾಲ್". Unicode has them in the same order.
const DISTANCE = 0x0c80 - 0x0c00;
const toKannada = (text: string): string => text.replace(/\p{Script=Telugu}/gu, (letter) => String.fromCodePoint(letter.codePointAt(0)! + DISTANCE));

export const kannadaStandard: ScriptPack = {
  lang: 'kn',
  follows: ['e', 'i', 'ir', 'i$'],
  doubled: 'single',
  graphemes: teluguStandard.graphemes.map((grapheme) => ({ ...grapheme, text: toKannada(grapheme.text) })),
  distinct: true,
};
