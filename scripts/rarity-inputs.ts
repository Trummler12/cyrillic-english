import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { packFor } from '../src/engine/packs/index.ts';
import { parseIpa, stripStress } from '../src/engine/phonemes.ts';
import { toSegments } from '../src/engine/phonetics.ts';
import { TABLE } from '../src/engine/sounds.ts';
import type { Dialect, ScriptVariant } from '../src/shared/catalog.ts';
import { ENOUGH_WORDS, HIGHEST_MATCH, LOWEST_MATCH } from '../src/shared/config.ts';

const text = async (path: string): Promise<string> => (await readFile(new URL(`../${path}`, import.meta.url), 'utf8')).replaceAll('\r\n', '\n');
/** Everything that the search and the letter values are worked out by, but for the sounds, of which only those count that a pair has. */
const ENGINE = ['coverage', 'levels', 'phonetics', 'rarity', 'transliterate'].map((name) => `src/engine/${name}.ts`);
/** Rewording a comment changes no value. */
const withoutComments = (source: string): string => source.split('\n').filter((line) => !/^\s*(?:\/\/|\/?\*)/.test(line)).join('\n');

/** What the engine itself compares others with, or puts in the place of others. */
const ALWAYS = ['i', 'ɪ', 'e', 'e̞', 'ɛ', 'a', 'o', 'o̞', 'ɔ', 'ʊ', 'ə', 'j', 'ʲ', 'ʝ', 'n', 'l', 't', 'd', 'ɴ'];

/** The phonemes of a sample with the sounds they have at the end of a word and before a vowel, and what those and the ones of a pack are like. */
function soundsIn(sample: string, pack: ReturnType<typeof packFor>): unknown {
  const phonemes = [...new Set(sample.split('\n').flatMap((line) => parseIpa(line.split('\t')[1] ?? '').map(stripStress)))].sort();
  const read = phonemes.map((phoneme) => [phoneme, ...[[phoneme], [phoneme, 'a'], [phoneme, 'i']].map((some) => toSegments(some).map(({ sound }) => sound))]);
  const sounds = new Set([...ALWAYS, ...read.flat(2), ...pack.graphemes.flatMap(({ sounds }) => sounds.split(' '))]);
  return [read, [...sounds].sort().filter((sound) => sound in TABLE).map((sound) => [sound, TABLE[sound]])];
}

/** What a pack has for other languages changes nothing for this one, as `packFor` has already picked what counts. */
const ownOnly = (key: string, value: unknown): unknown => (key === 'additions' || key === 'only' || key === 'except' ? undefined : value);

/**
 * Stands for all that the default match, the levels and the letter values of a script in a dialect depend on. Working them out takes seconds for each pair,
 * so with many scripts, a test cannot do it over and over; comparing this tells whether they are out of date.
 */
export async function rarityInputs(variant: ScriptVariant, dialect: Dialect): Promise<string> {
  const hash = createHash('sha256');
  for (const path of ENGINE) hash.update(withoutComments(await text(path)));
  const pack = packFor(variant, dialect);
  const sample = await text(`public/sample/${dialect}.tsv`);
  hash.update(JSON.stringify([dialect, ENOUGH_WORDS, LOWEST_MATCH, HIGHEST_MATCH, pack, soundsIn(sample, pack)], ownOnly));
  hash.update(sample);
  return hash.digest('hex').slice(0, 16);
}
