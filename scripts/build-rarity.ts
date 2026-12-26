// Builds src/engine/packs/rarity.json: what each letter of a script is worth for being rare in a dialect.
// To be run after a change to a script pack, to the sound distances or to the word sample; a unit test notices if it is due.
import { readFile, writeFile } from 'node:fs/promises';
import { parseSample } from '../src/engine/coverage.ts';
import { PACKS } from '../src/engine/packs/index.ts';
import { bonusesFor } from '../src/engine/rarity.ts';
import { defaultMatchOf, LANGUAGES, type ScriptVariant } from '../src/shared/catalog.ts';

const samples = await Promise.all(Object.values(LANGUAGES).flat().map(async (dialect) => (
  { dialect, sample: parseSample(await readFile(new URL(`../public/sample/${dialect}.tsv`, import.meta.url), 'utf8')) })));

// One line for each dialect below its script, so that the values of the same letters can be compared.
const blocks = Object.entries(PACKS).map(([variant, pack]) => {
  const rows = samples.map(({ dialect, sample }) =>
    `    "${dialect}": ${JSON.stringify(bonusesFor(sample, pack, defaultMatchOf(variant as ScriptVariant)))}`);
  return `  "${variant}": {\n${rows.join(',\n')}\n  }`;
});
await writeFile(new URL('../src/engine/packs/rarity.json', import.meta.url), `{\n${blocks.join(',\n')}\n}\n`);
