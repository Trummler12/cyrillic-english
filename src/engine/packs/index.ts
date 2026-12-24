import type { ScriptVariant } from '../../shared/catalog.ts';
import type { ScriptPack } from '../script-pack.ts';
import { cyrillicRussian } from './cyrillic-russian.ts';

export const PACKS: Record<ScriptVariant, ScriptPack> = { 'cyrillic-russian': cyrillicRussian };
