import type { Dialect, ScriptVariant } from '../../shared/catalog.ts';
import type { ScriptPack } from '../script-pack.ts';
import { cyrillicRussian } from './cyrillic-russian.ts';
import { greekModern } from './greek-modern.ts';
import rarity from './rarity.json' with { type: 'json' };

export const PACKS: Record<ScriptVariant, ScriptPack> = {
  'cyrillic-russian': cyrillicRussian,
  'greek-modern': greekModern,
};

const { description: _, ...bonuses } = rarity;
/** What the letters of a script are worth for being rare in a dialect, from scripts/build-rarity.ts. */
export const BONUSES: Record<ScriptVariant, Record<Dialect, Record<string, number>>> = bonuses;
