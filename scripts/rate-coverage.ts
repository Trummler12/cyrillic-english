// Prints the table in docs/contributing/pronunciation-data.md: how much running text a script respells at a minimum match.
import { readFile } from 'node:fs/promises';
import { matchesOf, parseSample, shares } from '../src/engine/coverage.ts';
import { packFor } from '../src/engine/packs/index.ts';
import { createTransliterator } from '../src/engine/transliterate.ts';
import { defaultMatchOf, LANGUAGES, SCRIPTS } from '../src/shared/catalog.ts';

const MINIMUMS = [70, 75, 80, 85, 90, 95];
const rows = [
  ['Script', 'Dialect', 'At its default', ...MINIMUMS.map((min) => `${min} %`)],
  Array.from({ length: 3 + MINIMUMS.length }, () => '---'),
];
for (const variant of Object.values(SCRIPTS).flat()) {
  for (const dialect of Object.values(LANGUAGES).flat()) {
    const transliterate = createTransliterator(packFor(variant, dialect));
    const sample = parseSample(await readFile(new URL(`../public/sample/${dialect}.tsv`, import.meta.url), 'utf8'));
    const matches = matchesOf(sample, transliterate);
    const share = (min: number): string => `${(100 * shares(sample.weights, [{ matches, min }])[0]!).toFixed(0)} %`;
    const usual = defaultMatchOf(dialect, variant);
    rows.push([variant, dialect, `${share(usual)} (${usual} %)`, ...MINIMUMS.map(share)]);
  }
}
console.log(rows.map((row) => `| ${row.join(' | ')} |`).join('\n').replaceAll(/\| ---(?= \|)/g, '|---').replaceAll('--- |', '---|'));
