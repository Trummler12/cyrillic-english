import { ABBREVIATIONS, read } from '../../src/lang/sr/read.ts';
import { type Dict, type Dictionaries, wordCounts } from './sources.ts';

/** Two Latin letters for one Cyrillic, except where a first part of a word ends between them: "инјекција", "надживети". */
const PAIRS: readonly (readonly [RegExp, string])[] = [
  [/^(in|kon)j(?=ek|unk|ug)/, '$1ј'], [/^tanjug/, 'танјуг'], [/^(vanj)(?=ezi)/, 'ванј'], [/^(na|po|o|pre)dž(?=iv|al|anr|nj)/, '$1дж'],
  [/lj/g, 'љ'], [/nj/g, 'њ'], [/dž/g, 'џ'],
];
const SINGLE = Object.fromEntries([...'abvgdđežzijklmnoprstćufhcčš'].map((latin, i) => [latin, [...'абвгдђежзијклмнопрстћуфхцчш'][i]!]));

function cyrillic(word: string): string {
  const text = PAIRS.reduce((all, [pattern, to]) => all.replace(pattern, to), word);
  return [...text].map((one) => SINGLE[one] ?? one).join('');
}

/** The page reads rarer words by the same rules, so the list only has to tell short words from abbreviations. */
const MOST = 50_000;

/** The subtitles are mostly in Latin letters. Spelled in Cyrillic, their foreign words become ones that no text has. */
export async function serbian(): Promise<Dictionaries> {
  const sums = new Map<string, number>();
  let total = 0;
  for (const [word, count] of await wordCounts('sr')) {
    const key = cyrillic(word.toLowerCase());
    sums.set(key, (sums.get(key) ?? 0) + count);
    total += count;
  }
  const dict: Dict = new Map();
  let known = 0;
  for (const [word, count] of [...sums].sort((a, b) => b[1] - a[1])) {
    if (dict.size === MOST) break;
    if (ABBREVIATIONS.has(word)) continue;
    // No consonant is written twice, but foreign ones in Latin letters.
    if (/([бвгжзклмнпрстфхцчш])\1/.test(word)) continue;
    // Those without a vowel are abbreviations, except for "с", "к" and such as "прст".
    const phonemes = /[аеиоур]|^[ск]$/.test(word) ? read(word) : null;
    if (!phonemes) continue;
    dict.set(word, [phonemes]);
    known += count;
  }
  console.log(`sr-rs: ${((100 * known) / total).toFixed(1)} % of running text`);
  return { 'sr-rs': dict };
}
