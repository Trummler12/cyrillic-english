import type { Dialect, ScriptVariant } from '../../shared/catalog.ts';
import type { ScriptPack } from '../script-pack.ts';
// The imports of a script stay together, so that branches which add different ones are easy to merge.
import { cyrillicRussian } from './cyrillic-russian.ts';
import cyrillicRussianRarity from './rarity/cyrillic-russian.json' with { type: 'json' };
import { cyrillicUkrainian } from './cyrillic-ukrainian.ts';
import cyrillicUkrainianRarity from './rarity/cyrillic-ukrainian.json' with { type: 'json' };
import { greekModern } from './greek-modern.ts';
import greekModernRarity from './rarity/greek-modern.json' with { type: 'json' };
import { hangulKorean } from './hangul.ts';
import hangulKoreanRarity from './rarity/hangul-korean.json' with { type: 'json' };
import { kanaHiragana, kanaKatakana } from './kana.ts';
import kanaHiraganaRarity from './rarity/kana-hiragana.json' with { type: 'json' };
import kanaKatakanaRarity from './rarity/kana-katakana.json' with { type: 'json' };

export const PACKS: Record<ScriptVariant, ScriptPack> = {
  'cyrillic-russian': cyrillicRussian,
  'cyrillic-ukrainian': cyrillicUkrainian,
  'greek-modern': greekModern,
  'hangul-korean': hangulKorean,
  'kana-hiragana': kanaHiragana,
  'kana-katakana': kanaKatakana,
};

type Bonuses = Record<Dialect, Record<string, number>>;
const values = ({ description: _, ...bonuses }: Bonuses & { description: string }): Bonuses => bonuses;
/** What the letters of a script are worth for being rare in a dialect, from scripts/build-rarity.ts. */
export const BONUSES: Record<ScriptVariant, Bonuses> = {
  'cyrillic-russian': values(cyrillicRussianRarity),
  'cyrillic-ukrainian': values(cyrillicUkrainianRarity),
  'greek-modern': values(greekModernRarity),
  'hangul-korean': values(hangulKoreanRarity),
  'kana-hiragana': values(kanaHiraganaRarity),
  'kana-katakana': values(kanaKatakanaRarity),
};
