// Builds src/engine/packs/rarity/: what each letter of a script is worth for being rare in a dialect.
// To be run after a change to a script pack, to the sound distances or to the word sample; a unit test notices if it is due.
// Only the scripts whose values are out of date are worked out. Names of variants after "--" do so for those in any case.
import { readFile, writeFile } from 'node:fs/promises';
import { LANGUAGES, SCRIPTS, type ScriptVariant } from '../src/shared/catalog.ts';
import { letterValues } from './letter-values.ts';
import { rarityInputs } from './rarity-inputs.ts';

/**
 * One line for each dialect, with every letter in a column of its own, so that its values can be compared.
 * A letter that is worth nothing in a dialect leaves a gap.
 */
function table(rows: readonly { dialect: string; bonuses: Record<string, number> }[], nameWidth: number): string {
  const letters = [...new Set(rows.flatMap(({ bonuses }) => Object.keys(bonuses)))].sort();
  const width = Math.max(...rows.flatMap(({ bonuses }) => Object.values(bonuses).map((value) => value.toFixed(2).length)));
  return rows.map(({ dialect, bonuses }) => {
    const last = letters.findLast((letter) => letter in bonuses);
    const cells = letters.map((letter) => {
      const name = `"${letter}": `;
      if (!(letter in bonuses)) return ' '.repeat(name.length + width + 2);
      return name + bonuses[letter]!.toFixed(2).padStart(width) + (letter === last ? '' : ', ');
    });
    return `  ${`"${dialect}":`.padEnd(nameWidth + 3)} {${cells.join('').trimEnd()}}`;
  }).join(',\n');
}

// JSON has no comments.
const DESCRIPTION = 'What each letter is worth for being rare, by dialect; higher is rarer. '
  + 'A gap means that the letter is common enough there to be worth nothing. '
  + 'No letters at all mean that no word would change. Built by `npm run build:rarity`.';

const dialects = Object.values(LANGUAGES).flat();
const nameWidth = Math.max(...dialects.map((dialect) => dialect.length));
const wanted = process.argv.slice(2);
const all = Object.values(SCRIPTS).flat();
const unknown = wanted.filter((name) => !(all as string[]).includes(name));
if (unknown.length > 0) throw new Error(`Not in the catalog: ${unknown.join(', ')}`);
const file = (variant: string): URL => new URL(`../src/engine/packs/rarity/${variant}.json`, import.meta.url);
const inputs = new Map(await Promise.all(all.map(async (variant) => [variant, await rarityInputs(variant)] as const)));
const isStale = async (variant: ScriptVariant): Promise<boolean> => JSON.parse(await readFile(file(variant), 'utf8')).inputs !== inputs.get(variant);
const stale = await Promise.all(all.map(isStale));
const variants = all.filter((variant, i) => (wanted.length === 0 ? stale[i] : wanted.includes(variant)));
console.log(variants.length > 0 ? `Working out ${variants.join(', ')}` : 'Everything is up to date.');
const values = await letterValues(variants.flatMap((variant) => dialects.map((dialect) => ({ dialect, variant }))));
await Promise.all(variants.map((variant, at) => {
  const rows = dialects.map((dialect, i) => ({ dialect, bonuses: values[at * dialects.length + i]! }));
  return writeFile(file(variant),
    `{\n  "description": ${JSON.stringify(DESCRIPTION)},\n  "inputs": "${inputs.get(variant)}",\n${table(rows, nameWidth)}\n}\n`);
}));
