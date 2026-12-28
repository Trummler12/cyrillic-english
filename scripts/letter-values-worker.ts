import { readFile } from 'node:fs/promises';
import { parentPort } from 'node:worker_threads';
import { matchesOf, parseSample, startMatch } from '../src/engine/coverage.ts';
import { packFor } from '../src/engine/packs/index.ts';
import { bonusesFor, RATED_FROM } from '../src/engine/rarity.ts';
import { createTransliterator } from '../src/engine/transliterate.ts';
import type { Pair, Values } from './letter-values.ts';

parentPort!.on('message', async ({ dialect, variant }: Pair) => {
  const sample = parseSample(await readFile(new URL(`../public/sample/${dialect}.tsv`, import.meta.url), 'utf8'));
  const pack = packFor(variant, dialect);
  const match = startMatch(sample.weights, matchesOf(sample, createTransliterator(pack)));
  parentPort!.postMessage({ match, bonuses: bonusesFor(sample, pack, Math.min(match, RATED_FROM)) } satisfies Values);
});
