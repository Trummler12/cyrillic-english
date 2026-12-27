import { readFile } from 'node:fs/promises';
import { parentPort } from 'node:worker_threads';
import { parseSample } from '../src/engine/coverage.ts';
import { packFor } from '../src/engine/packs/index.ts';
import { bonusesFor } from '../src/engine/rarity.ts';
import { defaultMatchOf } from '../src/shared/catalog.ts';
import type { Pair } from './letter-values.ts';

parentPort!.on('message', async ({ dialect, variant }: Pair) => {
  const sample = parseSample(await readFile(new URL(`../public/sample/${dialect}.tsv`, import.meta.url), 'utf8'));
  parentPort!.postMessage(bonusesFor(sample, packFor(variant, dialect), defaultMatchOf(dialect, variant)));
});
