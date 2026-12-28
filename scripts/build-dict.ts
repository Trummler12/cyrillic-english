// Builds public/dict/*.tsv from the upstream pronunciation dictionaries, and from a word list
// public/sample/*.tsv, which stands for running text when the popup estimates how much is respelled.
// Sources are pinned to a commit so that a rebuild gives the same files.
// `npm run build:dict` builds all languages; names after `--` limit it to those.
import { mkdir, writeFile } from 'node:fs/promises';
import type { Language } from '../src/shared/catalog.ts';
import { german } from './dict/de.ts';
import { english } from './dict/en.ts';
import { italian } from './dict/it.ts';
import { spanish } from './dict/es.ts';
import { french } from './dict/fr.ts';
import { portuguese } from './dict/pt.ts';
import { dutch } from './dict/nl.ts';
import { polish } from './dict/pl.ts';
import { czech } from './dict/cs.ts';
import { hungarian } from './dict/hu.ts';
import { russian } from './dict/ru.ts';
import { ukrainian } from './dict/uk.ts';
import { greek } from './dict/el.ts';
import { finnish } from './dict/fi.ts';
import { turkish } from './dict/tr.ts';
import { bulgarian } from './dict/bg.ts';
import { romanian } from './dict/ro.ts';
import { slovak } from './dict/sk.ts';
import { croatian } from './dict/hr.ts';
import { indonesian } from './dict/id.ts';
import type { Dictionaries } from './dict/sources.ts';

const BUILDERS: Record<Language, () => Promise<Dictionaries>> = {
  en: english,
  de: german,
  it: italian,
  es: spanish,
  fr: french,
  pt: portuguese,
  nl: dutch,
  pl: polish,
  cs: czech,
  hu: hungarian,
  ru: russian,
  uk: ukrainian,
  el: greek,
  fi: finnish,
  tr: turkish,
  bg: bulgarian,
  ro: romanian,
  sk: slovak,
  hr: croatian,
  id: indonesian,
};

// The most frequent words as they are, then evenly spaced picks that stand for the words around them.
const HEAD = 500;
// With 500, what a rare letter is worth changed noticeably when other words got picked.
const PICKS = 1500;

const wanted = process.argv.slice(2);
const unknown = wanted.filter((name) => !Object.hasOwn(BUILDERS, name));
if (unknown.length > 0) throw new Error(`Not in the catalog: ${unknown.join(', ')}`);
await mkdir(new URL('../public/sample/', import.meta.url), { recursive: true });

for (const [language, build] of Object.entries(BUILDERS)) {
  if (wanted.length > 0 && !wanted.includes(language)) continue;
  const { dicts, counts } = await build();
  for (const [name, dict] of Object.entries(dicts)) {
    const body = [...dict]
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([word, list]) => `${word}\t${list.join('|')}`)
      .join('\n');
    await writeFile(new URL(`../public/dict/${name}.tsv`, import.meta.url), body + '\n');
    console.log(`${name}: ${dict.size} words`);

    const words = counts.filter(([word]) => dict.get(word)?.length);
    const total = words.reduce((sum, [, count]) => sum + count, 0);
    const tail = words.slice(HEAD);
    const step = tail.reduce((sum, [, count]) => sum + count, 0) / PICKS;
    const sample = words.slice(0, HEAD);
    let passed = 0;
    let next = step / 2;
    for (const [word, count] of tail) {
      passed += count;
      if (passed < next) continue;
      sample.push([word, step]);
      next += step;
    }
    const rows = sample.map(([word, weight]) => `${word}\t${dict.get(word)![0]}\t${((1e6 * weight) / total).toFixed(0)}`);
    await writeFile(new URL(`../public/sample/${name}.tsv`, import.meta.url), rows.join('\n') + '\n');
    console.log(`${name}: sample of ${rows.length} words`);
  }
}
