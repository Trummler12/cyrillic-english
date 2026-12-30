import type { Grapheme, ScriptPack } from '../script-pack.ts';
import { cyrillicSerbian } from './cyrillic-serbian.ts';

const LATIN: Readonly<Record<string, string>> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'đ', е: 'e', ж: 'ž', з: 'z', и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj',
  о: 'o', п: 'p', р: 'r', с: 's', т: 't', ћ: 'ć', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'č', џ: 'dž', ш: 'š',
};
const inLatin = (graphemes: readonly Grapheme[]): Grapheme[] =>
  graphemes.map((one) => ({ ...one, text: [...one.text].map((letter) => LATIN[letter]!).join('') }));

/** Croatian has a letter, or two that count as one, for each of Serbian Cyrillic, and spells by the same rule: "write as you speak". */
export const latinCroatian: ScriptPack = {
  ...cyrillicSerbian,
  lang: 'hr-Latn',
  graphemes: inLatin(cyrillicSerbian.graphemes),
  additions: Object.fromEntries(Object.entries(cyrillicSerbian.additions!).map(([language, letters]) => [language, inLatin(letters)])),
  // Each letter has a sound of its own.
  distinct: true,
  example: 'čšž',
};
