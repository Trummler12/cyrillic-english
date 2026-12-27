import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { packFor } from '../src/engine/packs/index.ts';
import { defaultMatchOf, LANGUAGES, type ScriptVariant } from '../src/shared/catalog.ts';

const text = async (path: string): Promise<string> => (await readFile(new URL(`../${path}`, import.meta.url), 'utf8')).replaceAll('\r\n', '\n');
/** Everything that the search and the letter values are worked out by. */
const ENGINE = ['coverage', 'phonemes', 'phonetics', 'rarity', 'transliterate'].map((name) => `src/engine/${name}.ts`);
/** Rewording a comment changes no value. */
const withoutComments = (source: string): string => source.split('\n').filter((line) => !/^\s*(?:\/\/|\/?\*)/.test(line)).join('\n');

/**
 * Stands for all that the letter values of a script depend on. Working them out takes seconds for each pair,
 * so with many scripts, a test cannot do it over and over; comparing this tells whether they are out of date.
 */
export async function rarityInputs(variant: ScriptVariant): Promise<string> {
  const hash = createHash('sha256');
  for (const path of ENGINE) hash.update(withoutComments(await text(path)));
  for (const dialect of Object.values(LANGUAGES).flat()) {
    hash.update(JSON.stringify([dialect, defaultMatchOf(dialect, variant), packFor(variant, dialect)]));
    hash.update(await text(`public/sample/${dialect}.tsv`));
  }
  return hash.digest('hex').slice(0, 16);
}
