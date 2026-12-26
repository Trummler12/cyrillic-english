// Builds src/engine/packs/rarity.json: what each letter of a script is worth for being rare in a dialect.
// To be run after a change to a script pack, to the sound distances or to the word sample; a unit test notices if it is due.
import { readFile, writeFile } from 'node:fs/promises';
import { parseSample } from '../src/engine/coverage.ts';
import { PACKS } from '../src/engine/packs/index.ts';
import { bonusesFor } from '../src/engine/rarity.ts';
import { defaultMatchOf, LANGUAGES, type ScriptVariant } from '../src/shared/catalog.ts';

const samples = await Promise.all(Object.values(LANGUAGES).flat().map(async (dialect) => (
  { dialect, sample: parseSample(await readFile(new URL(`../public/sample/${dialect}.tsv`, import.meta.url), 'utf8')) })));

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
    return `    ${`"${dialect}":`.padEnd(nameWidth + 3)} {${cells.join('').trimEnd()}}`;
  }).join(',\n');
}

// JSON has no comments.
const DESCRIPTION = 'What each letter is worth for being rare, by script and dialect; higher is rarer. '
  + 'A gap means that the letter is common enough there to be worth nothing. '
  + 'No letters at all mean that no word would change. Built by `npm run build:rarity`.';

// The same for all scripts, however long the name of a dialect or language is.
const nameWidth = Math.max(...samples.map(({ dialect }) => dialect.length));
const blocks = Object.entries(PACKS).map(([variant, pack]) => {
  const rows = samples.map(({ dialect, sample }) => ({ dialect, bonuses: bonusesFor(sample, pack, defaultMatchOf(variant as ScriptVariant)) }));
  return `  "${variant}": {\n${table(rows, nameWidth)}\n  }`;
});
await writeFile(new URL('../src/engine/packs/rarity.json', import.meta.url), `{\n  "description": ${JSON.stringify(DESCRIPTION)},\n${blocks.join(',\n')}\n}\n`);
