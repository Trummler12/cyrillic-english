import { PART_NAMES } from '../dom/parts.ts';
import type { Choice, ScriptChoice, Tint } from './catalog.ts';
import { HIGHEST_MATCH, LOWEST_MATCH, MOST_RARE, STRONGEST_TINT } from './config.ts';
import { hasPage, pageOf, parseAddress, siteOf } from './exclusions.ts';
import type { Settings } from './settings.ts';

/** Settings as they are stored. What was never chosen is missing, so that it keeps following the start values. */
export type Stored = Partial<Settings>;

const APP = 'cyrillic-english';
/** To be raised when a file can no longer be read as before. */
const FORMAT = 1;

export const writeBackup = (settings: Stored): string => `${JSON.stringify({ app: APP, format: FORMAT, settings }, null, 2)}\n`;

type Fields = Record<string, unknown>;
const isFields = (value: unknown): value is Fields => typeof value === 'object' && value !== null && !Array.isArray(value);
const isWithin = (value: unknown, least: number, most: number): value is number => typeof value === 'number' && value >= least && value <= most;
const only = <T>(fields: Fields, fits: (value: unknown, key: string) => value is T): Record<string, T> =>
  Object.fromEntries(Object.entries(fields).filter((one): one is [string, T] => fits(one[1], one[0])));
const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean';

function readTint(value: unknown): Tint | undefined {
  if (!isFields(value) || !isWithin(value.hue, 0, 360) || !isWithin(value.strength, 0, STRONGEST_TINT)) return undefined;
  return { hue: value.hue, strength: value.strength };
}

/** Entries that this version does not know stay, as in the synced settings: a later one may have written the file. */
function readChoices(value: unknown): Choice[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const found = new Map<string, Choice>();
  for (const one of value) {
    if (!isFields(one) || typeof one.id !== 'string' || typeof one.variant !== 'string' || found.has(one.id)) continue;
    const tint = readTint(one.tint);
    found.set(one.id, {
      id: one.id, on: one.on !== false, variant: one.variant, ...(tint ? { tint } : {}), ...(isWithin(one.rare, 0, MOST_RARE) ? { rare: one.rare } : {}),
    });
  }
  return [...found.values()];
}

function readExcluded(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return [...new Set(value.flatMap((one) => {
    const address = typeof one === 'string' ? parseAddress(one) : null;
    if (!address) return [];
    return [(one as string).includes('/') && (hasPage(address) || !(one as string).includes('://')) ? pageOf(address) : siteOf(address)];
  }))];
}

/** Gives null for anything but a file with settings. Of those, it takes what fits, as nothing checks them later. */
export function readBackup(text: string): Stored | null {
  let file: unknown;
  try {
    file = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    return null;
  }
  if (!isFields(file) || file.app !== APP || file.format !== FORMAT || !isFields(file.settings)) return null;
  const { enabled, showIpa, languages, scripts, matches, pairs, parts, excluded } = file.settings;
  const all = {
    enabled: isBoolean(enabled) ? enabled : undefined,
    showIpa: isBoolean(showIpa) ? showIpa : undefined,
    languages: readChoices(languages) as Settings['languages'] | undefined,
    scripts: readChoices(scripts) as ScriptChoice[] | undefined,
    matches: isFields(matches) ? only(matches, (value): value is number => isWithin(value, LOWEST_MATCH, HIGHEST_MATCH)) : undefined,
    pairs: isFields(pairs) ? only(pairs, isBoolean) : undefined,
    parts: isFields(parts) ? only(parts, (value, key): value is boolean => isBoolean(value) && (PART_NAMES as readonly string[]).includes(key)) as Settings['parts'] : undefined,
    excluded: readExcluded(excluded),
  };
  return Object.fromEntries(Object.entries(all).filter(([, value]) => value !== undefined));
}
