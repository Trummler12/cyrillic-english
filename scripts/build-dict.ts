// Builds public/dict/*.tsv from the upstream pronunciation dictionaries. `npm run build:sample` is due afterwards.
// Sources are pinned to a commit so that a rebuild gives the same files.
// `npm run build:dict` builds all languages; names after `--` limit it to those.
import { writeFile } from 'node:fs/promises';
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
import { catalan } from './dict/ca.ts';
import { swedish } from './dict/sv.ts';
import { norwegian } from './dict/no.ts';
import { macedonian } from './dict/mk.ts';
import { serbian } from './dict/sr.ts';
import { correct } from './dict/corrections.ts';
import type { Dictionaries } from './dict/sources.ts';
import { WEAK, withWritten } from './dict/written.ts';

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
  ca: catalan,
  sv: swedish,
  no: norwegian,
  mk: macedonian,
  sr: serbian,
};

const wanted = process.argv.slice(2);
const unknown = wanted.filter((name) => !Object.hasOwn(BUILDERS, name));
if (unknown.length > 0) throw new Error(`Not in the catalog: ${unknown.join(', ')}`);

for (const [language, build] of Object.entries(BUILDERS)) {
  if (wanted.length > 0 && !wanted.includes(language)) continue;
  for (const [name, dict] of Object.entries(await build())) {
    // English is corrected before its accents are derived from each other.
    if (language !== 'en') correct(name, dict);
    const weak = WEAK[language as Language];
    const body = [...(weak ? withWritten(dict, weak) : dict)]
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([word, list]) => `${word}\t${list.join('|')}`)
      .join('\n');
    await writeFile(new URL(`../public/dict/${name}.tsv`, import.meta.url), body + '\n');
    console.log(`${name}: ${dict.size} words`);
  }
}
