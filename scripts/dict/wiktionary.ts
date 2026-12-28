import { createWriteStream, existsSync } from 'node:fs';
import { mkdir, readFile, rename } from 'node:fs/promises';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { createGzip, gunzipSync } from 'node:zlib';
import { lower } from '../../src/lang/words.ts';

/** A word of Wiktionary, as far as it says how it sounds or which forms it has. */
export interface Entry {
  word: string;
  /** Part of speech, as in "noun", "verb" or "name". */
  pos: string;
  /** Pronunciations in the order of the entry, with the accents or styles they belong to. */
  ipa: { text: string; tags: string[] }[];
  /** Inflected forms, and the word itself as dictionaries write it, which can have marks for the stress. */
  forms: string[];
}

/** The extracts are up to a gigabyte in size, so only what is needed is kept, outside of the repository. */
const CACHE = new URL('../../node_modules/.cache/cyrillic-english/', import.meta.url);

/** Without the marks for stress that only dictionaries write. */
export const unmarked = (text: string): string => text.normalize('NFD').replaceAll(/[\u0300\u0301]/g, '').normalize('NFC');

interface Source {
  word?: string;
  pos?: string;
  sounds?: { ipa?: string; tags?: string[]; note?: string }[];
  forms?: { form?: string; tags?: string[] }[];
}

/**
 * All entries of a language in the English Wiktionary, as extracted by kaikki.org. The extracts are
 * replaced now and then and cannot be pinned, so a rebuild may bring newer entries. Only words and
 * forms that are `wanted` are kept, or those that texts may write like one of them, and those that `also` fits.
 * All names with a pronunciation are kept as well.
 */
export async function wiktionary(language: string, wanted: ReadonlySet<string>, { alike = (word) => word, also }: { alike?: ((word: string) => string) | undefined; also?: RegExp | undefined } = {}): Promise<Entry[]> {
  const file = new URL(`${language}.jsonl.gz`, CACHE);
  if (!existsSync(file)) await reduce(language, (word) => wanted.has(word) || wanted.has(alike(word)) || (also?.test(word) ?? false), file);
  return gunzipSync(await readFile(file)).toString('utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line) as Entry);
}

async function reduce(language: string, wanted: (word: string) => boolean, file: URL): Promise<void> {
  const url = `https://kaikki.org/dictionary/${encodeURIComponent(language)}/kaikki.org-dictionary-${language.replaceAll(/[ -]/g, '')}.jsonl`;
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`${res.status} for ${url}`);
  console.log(`${language}: extract of ${res.headers.get('last-modified')}`);
  await mkdir(CACHE, { recursive: true });
  // Under another name until it is complete.
  const unfinished = new URL(`${file.href}.part`);
  const zip = createGzip();
  const done = once(zip.pipe(createWriteStream(fileURLToPath(unfinished))), 'finish');
  for await (const line of createInterface({ input: Readable.fromWeb(res.body as never), crlfDelay: Infinity })) {
    if (!line) continue;
    const { word, pos = '', sounds = [], forms = [] } = JSON.parse(line) as Source;
    if (!word || /\s/.test(word)) continue;
    const ipa = sounds.flatMap(({ ipa: text, tags = [], note }) => (text ? [{ text, tags: note ? [...tags, note] : tags }] : []));
    const isWanted = (form: string): boolean => wanted(form.toLowerCase()) || wanted(lower(form, 'ı')) || wanted(unmarked(form).toLowerCase());
    const inflected = [...new Set(forms.flatMap(({ form = '', tags = [] }) => (isWanted(form) && !tags.includes('romanization') ? [form] : [])))];
    if (inflected.length === 0 && !isWanted(word) && !(pos === 'name' && ipa.length > 0)) continue;
    if (!zip.write(`${JSON.stringify({ word, pos, ipa, forms: inflected } satisfies Entry)}\n`)) await once(zip, 'drain');
  }
  zip.end();
  await done;
  await rename(unfinished, file);
}
