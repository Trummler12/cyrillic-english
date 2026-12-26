// Builds src/engine/packs/rarity.json: what each letter of a script is worth for being rare in a dialect.
// To be run after a change to a script pack, to the sound distances or to the word sample; a unit test notices if it is due.
import { readFile, writeFile } from 'node:fs/promises';
import { parseSample } from '../src/engine/coverage.ts';
import { PACKS } from '../src/engine/packs/index.ts';
import { bonusesFor } from '../src/engine/rarity.ts';
import { defaultMatchOf, LANGUAGES, type ScriptVariant } from '../src/shared/catalog.ts';

const result: Record<string, Record<string, number>> = {};
for (const dialect of Object.values(LANGUAGES).flat()) {
  const sample = parseSample(await readFile(new URL(`../public/sample/${dialect}.tsv`, import.meta.url), 'utf8'));
  for (const [variant, pack] of Object.entries(PACKS)) {
    result[`${dialect}/${variant}`] = bonusesFor(sample, pack, defaultMatchOf(variant as ScriptVariant));
  }
}
const rows = Object.entries(result).map(([pair, bonuses]) => `  ${JSON.stringify(pair)}: ${JSON.stringify(bonuses)}`);
await writeFile(new URL('../src/engine/packs/rarity.json', import.meta.url), `{\n${rows.join(',\n')}\n}\n`);
