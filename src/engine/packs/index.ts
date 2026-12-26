import type { Dialect, ScriptVariant } from '../../shared/catalog.ts';
import type { ScriptPack } from '../script-pack.ts';
import { cyrillicRussian } from './cyrillic-russian.ts';
import { greekModern } from './greek-modern.ts';
import rarity from './rarity.json' with { type: 'json' };

export const PACKS: Record<ScriptVariant, ScriptPack> = {
  'cyrillic-russian': cyrillicRussian,
  'greek-modern': greekModern,
};

/** What letters are worth for being rare, from scripts/build-rarity.ts. */
export const BONUSES: Record<`${Dialect}/${ScriptVariant}`, Record<string, number>> = rarity;
