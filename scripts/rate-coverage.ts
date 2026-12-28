// Writes docs/contributing/coverage.md: how much running text a script respells at a minimum match.
import { readFile, writeFile } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { matchesOf, parseSample, shares } from '../src/engine/coverage.ts';
import { packFor } from '../src/engine/packs/index.ts';
import { createTransliterator } from '../src/engine/transliterate.ts';
import { defaultMatchOf, type Dialect, LANGUAGES, SCRIPTS, type ScriptVariant } from '../src/shared/catalog.ts';

const MINIMUMS = [70, 75, 80, 85, 90, 95];
const variants = Object.values(SCRIPTS).flat() as ScriptVariant[];
const dialects = Object.values(LANGUAGES).flat() as Dialect[];

async function rowOf(variant: ScriptVariant, dialect: Dialect): Promise<string[]> {
  const sample = parseSample(await readFile(new URL(`../public/sample/${dialect}.tsv`, import.meta.url), 'utf8'));
  const matches = matchesOf(sample, createTransliterator(packFor(variant, dialect)));
  const share = (min: number): string => `${(100 * shares(sample.weights, [{ matches, min }])[0]!).toFixed(0)} %`;
  const usual = defaultMatchOf(dialect, variant);
  return [variant, dialect, `${share(usual)} (${usual} %)`, ...MINIMUMS.map(share)];
}

if (isMainThread) {
  // Half of the machine stays free for other work. Every worker takes the scripts in turn.
  const count = Math.max(1, Math.floor(availableParallelism() / 2));
  const parts = await Promise.all(Array.from({ length: count }, (_, first) => new Promise<[string, string[][]][]>((resolve, reject) => {
    new Worker(new URL(import.meta.url), { workerData: { first, count } }).on('message', resolve).on('error', reject);
  })));
  const found = new Map(parts.flat());
  const rows = [
    ['Script', 'Dialect', 'At its default', ...MINIMUMS.map((min) => `${min} %`)],
    Array.from({ length: 3 + MINIMUMS.length }, () => '---'),
    ...variants.flatMap((variant) => found.get(variant)!),
  ];
  const table = rows.map((row) => `| ${row.join(' | ')} |`).join('\n').replaceAll(/\| ---(?= \|)/g, '|---').replaceAll('--- |', '---|');
  await writeFile(new URL('../docs/contributing/coverage.md', import.meta.url), `# Coverage

Share of running words respelled, by minimum match. Written by \`npm run rate:coverage\`, from the [sample of words](pronunciation-data.md#sample); words that the dictionaries lack do not count.

${table}
`);
} else {
  const { first, count } = workerData as { first: number; count: number };
  const own = variants.filter((_, i) => i % count === first);
  parentPort!.postMessage(await Promise.all(own.map(async (variant) => [variant, await Promise.all(dialects.map((dialect) => rowOf(variant, dialect)))])));
}
