// Builds src/engine/packs/rarity/: what each letter of a script is worth for being rare in a dialect,
// src/shared/default-matches.json: the minimum match that each pair of script and dialect starts with,
// and public/sample/levels/: how well the script suits each word of the sample, for the marks on the sliders.
// To be run after a change to a script pack, to the sound distances or to the word sample; a unit test notices if it is due.
// Only the pairs whose values are out of date are worked out, so that a new dialect leaves the others alone.
// Names of variants after "--" do so for all dialects of those in any case.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { defaultMatchOf, type Dialect, LANGUAGES, SCRIPTS } from '../src/shared/catalog.ts';
import defaultMatches from '../src/shared/default-matches.json' with { type: 'json' };
import { type Levels, parseLevels } from '../src/engine/levels.ts';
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
  + 'No letters at all mean that hardly any word would change. Built by `npm run build:rarity`.';

const dialects = Object.values(LANGUAGES).flat();
const nameWidth = Math.max(...dialects.map((dialect) => dialect.length));
const wanted = process.argv.slice(2);
const all = Object.values(SCRIPTS).flat();
const unknown = wanted.filter((name) => !(all as string[]).includes(name));
if (unknown.length > 0) throw new Error(`Not in the catalog: ${unknown.join(', ')}`);
const file = (variant: string): URL => new URL(`../src/engine/packs/rarity/${variant}.json`, import.meta.url);
interface Stored {
  inputs: Partial<Record<Dialect, string>>;
}
type Row = { dialect: Dialect; inputs: string; bonuses: Record<string, number>; match: number; levels: Levels; stale: boolean };
// Without its own value, a pair would get the usual one, which would then be stored as if it had been worked out.
const hasMatch = (variant: string, dialect: Dialect): boolean =>
  (defaultMatches as Partial<Record<string, Partial<Record<Dialect, number>>>>)[variant]?.[dialect] !== undefined;
const levelsFile = (variant: string): URL => new URL(`../public/sample/levels/${variant}.tsv`, import.meta.url);
const rows = new Map(await Promise.all(all.map(async (variant) => {
  const stored = JSON.parse(await readFile(file(variant), 'utf8')) as Stored & Partial<Record<Dialect, Record<string, number>>>;
  const levels = parseLevels(await readFile(levelsFile(variant), 'utf8').catch(() => ''));
  return [variant, await Promise.all(dialects.map(async (dialect): Promise<Row> => {
    const inputs = await rarityInputs(variant, dialect);
    const stale = !hasMatch(variant, dialect) || !levels.has(dialect) || (wanted.length === 0 ? stored.inputs?.[dialect] !== inputs : wanted.includes(variant));
    return { dialect, inputs, bonuses: stored[dialect] ?? {}, match: defaultMatchOf(dialect, variant), levels: levels.get(dialect) ?? '', stale };
  }))] as const;
})));
const pairs = [...rows].flatMap(([variant, all]) => all.filter(({ stale }) => stale).map((row) => ({ variant, row })));
console.log(pairs.length > 0 ? `Working out ${pairs.map(({ variant, row }) => `${variant} for ${row.dialect}`).join(', ')}` : 'Everything is up to date.');
const values = await letterValues(pairs.map(({ variant, row: { dialect } }) => ({ dialect, variant })));
pairs.forEach(({ row }, i) => { Object.assign(row, values[i]); });
const widest = Math.max(...all.map((variant) => variant.length));
const matches = all.map((variant) =>
  `  ${`"${variant}":`.padEnd(widest + 3)} { ${rows.get(variant)!.map(({ dialect, match }) => `"${dialect}": ${match}`).join(', ')} }`);
await writeFile(new URL('../src/shared/default-matches.json', import.meta.url), `{\n${matches.join(',\n')}\n}\n`);
await mkdir(new URL('../public/sample/levels/', import.meta.url), { recursive: true });
await Promise.all([...new Set(pairs.map(({ variant }) => variant))].map(async (variant) => {
  const all = rows.get(variant)!;
  await writeFile(levelsFile(variant), all.map(({ dialect, levels }) => `${dialect}\t${levels}\n`).join(''));
  const inputs = all.map((row) => `    "${row.dialect}": "${row.inputs}"`).join(',\n');
  return writeFile(file(variant),
    `{\n  "description": ${JSON.stringify(DESCRIPTION)},\n  "inputs": {\n${inputs}\n  },\n${table(all, nameWidth)}\n}\n`);
}));
