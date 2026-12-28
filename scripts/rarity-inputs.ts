import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { packFor } from '../src/engine/packs/index.ts';
import type { Dialect, ScriptVariant } from '../src/shared/catalog.ts';
import { ENOUGH_WORDS, HIGHEST_MATCH, LOWEST_MATCH } from '../src/shared/config.ts';

const text = async (path: string): Promise<string> => (await readFile(new URL(`../${path}`, import.meta.url), 'utf8')).replaceAll('\r\n', '\n');
/** Everything that the search and the letter values are worked out by. */
const ENGINE = ['coverage', 'levels', 'phonemes', 'phonetics', 'rarity', 'transliterate'].map((name) => `src/engine/${name}.ts`);
/** Rewording a comment changes no value. */
const withoutComments = (source: string): string => source.split('\n').filter((line) => !/^\s*(?:\/\/|\/?\*)/.test(line)).join('\n');

/**
 * Stands for all that the default match, the levels and the letter values of a script in a dialect depend on. Working them out takes seconds for each pair,
 * so with many scripts, a test cannot do it over and over; comparing this tells whether they are out of date.
 */
export async function rarityInputs(variant: ScriptVariant, dialect: Dialect): Promise<string> {
  const hash = createHash('sha256');
  for (const path of ENGINE) hash.update(withoutComments(await text(path)));
  hash.update(JSON.stringify([dialect, ENOUGH_WORDS, LOWEST_MATCH, HIGHEST_MATCH, packFor(variant, dialect)]));
  hash.update(await text(`public/sample/${dialect}.tsv`));
  return hash.digest('hex').slice(0, 16);
}
