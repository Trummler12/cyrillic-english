// Builds public/sample/*.tsv: words that stand for running text when the popup estimates how much is respelled,
// and when letters are rated. The words come from articles of Wikipedia and are read as on a page, with the
// dictionaries in public/dict/. To be run after a change to those; names of languages after `--` limit it to them.
// `npm run build:rarity` is due afterwards. Needs the program bzip2.
import { spawn } from 'node:child_process';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { CAPITAL, lookUp, parseDictionary } from '../src/lang/dictionary.ts';
import { RULES } from '../src/lang/rules.ts';
import { findWords, isAcronym } from '../src/lang/words.ts';
import { type Dialect, type Language, LANGUAGES } from '../src/shared/catalog.ts';

/** Old dumps are deleted after some weeks, so that a later rebuild needs a newer one. */
const DUMP = '20261220';
/** The articles come in no order, so the beginning of a dump is a fair choice of them. This much has millions of words. */
const BYTES = 40_000_000;
/** The rest is mostly footnotes and lists of literature, full of "retrieved" and names of months. */
const PROSE = 0.4;
/** Shorter ones are mostly written by programs, all with the same words. */
const SHORTEST = 1500;
/** What an article counts for at most, in characters, so that no topic stands out. */
const LONGEST = 6000;
/** What a program wrote by the thousands about one topic: half of the Macedonian articles are about stars and galaxies. */
const SERIES: Partial<Record<Language, RegExp>> = { mk: /соѕвездие/ };

// The most frequent words as they are, then evenly spaced picks that stand for the words around them.
const HEAD = 500;
// With 500, what a rare letter is worth changed noticeably when other words got picked.
const PICKS = 1500;

const cache = new URL('../node_modules/.cache/cyrillic-english/wikipedia/', import.meta.url);

async function dumpOf(language: string): Promise<URL> {
  const file = new URL(`${language}-${DUMP}.bz2`, cache);
  if (existsSync(file)) return file;
  const wiki = `${language}wiki_content`;
  const res = await fetch(`https://dumps.wikimedia.org/other/cirrus_search_index/${DUMP}/index_name=${wiki}/${wiki}-${DUMP}-00000.json.bz2`, {
    headers: { 'Range': `bytes=0-${BYTES - 1}`, 'User-Agent': 'text-sampler/1.0' },
  });
  if (!res.ok) throw new Error(`${res.status} for the dump of ${language}`);
  await mkdir(cache, { recursive: true });
  const part = new URL(`${file.href}.part`);
  await writeFile(part, res.body!);
  await rename(part, file);
  return file;
}

/** The text of articles, without tables, captions and headings. */
async function* articles(dump: URL, series?: RegExp): AsyncGenerator<string> {
  const unpack = spawn('bzip2', ['-dc'], { stdio: ['pipe', 'pipe', 'ignore'] });
  // It gives up where the part of the dump ends, which is in the middle of a line.
  unpack.stdin.on('error', () => {});
  createReadStream(dump).pipe(unpack.stdin);
  for await (const line of createInterface({ input: unpack.stdout })) {
    if (line.startsWith('{"index"')) continue;
    let article: { text?: string; page_type?: string };
    try {
      article = JSON.parse(line) as typeof article;
    } catch {
      return;
    }
    if (article.text && series?.test(article.text)) continue;
    if (article.page_type !== 'redirect' && (article.text?.length ?? 0) >= SHORTEST) yield article.text!.slice(0, Math.min(LONGEST, PROSE * article.text!.length));
  }
}

const wanted = process.argv.slice(2);
const unknown = wanted.filter((name) => !Object.hasOwn(LANGUAGES, name));
if (unknown.length > 0) throw new Error(`Not in the catalog: ${unknown.join(', ')}`);

for (const [language, dialects] of Object.entries(LANGUAGES) as [Language, readonly Dialect[]][]) {
  if (wanted.length > 0 && !wanted.includes(language)) continue;
  const rules = RULES[language];
  const readers = await Promise.all(dialects.map(async (dialect) => {
    const dict = parseDictionary(await readFile(new URL(`../public/dict/${dialect}.tsv`, import.meta.url), 'utf8'));
    return { dialect, dict, known: new Map<string, string[] | null>(), counts: new Map<string, number>(), read: 0 };
  }));
  const segmenter = new Intl.Segmenter(language, { granularity: 'sentence' });
  let running = 0;
  for await (const text of articles(await dumpOf(language), SERIES[language])) {
    for (const { segment: sentence } of segmenter.segment(text)) {
      const words = findWords(sentence, rules.letters);
      words.forEach((word, at) => {
        if (isAcronym(word.text, sentence, words)) return;
        if (rules.isShortened(word, sentence.slice(Math.max(0, word.start - 4), word.start), sentence.slice(word.end, word.end + 4))) return;
        running++;
        for (const reader of readers) {
          let variants = reader.known.get(word.key);
          if (variants === undefined) reader.known.set(word.key, (variants = lookUp(reader.dict, word.key, rules)));
          // Words that the dictionary lacks do not count, as nobody sees them respelled at any setting. Neither do those that stay open.
          const ipa = variants && rules.pickPronunciation(word.key, variants, { sentence, words, at })?.replace(CAPITAL, '');
          if (!ipa) continue;
          reader.read++;
          const row = `${word.key}\t${ipa}`;
          reader.counts.set(row, (reader.counts.get(row) ?? 0) + 1);
        }
      });
    }
  }

  for (const { dialect, counts, read } of readers) {
    const all = [...counts].sort(([a, m], [b, n]) => n - m || (a < b ? -1 : 1));
    const tail = all.slice(HEAD);
    const step = tail.reduce((sum, [, count]) => sum + count, 0) / PICKS;
    const sample = all.slice(0, HEAD);
    let passed = 0;
    let next = step / 2;
    for (const [row, count] of tail) {
      passed += count;
      if (passed < next) continue;
      sample.push([row, step]);
      next += step;
    }
    const rows = sample.map(([row, weight]) => `${row}\t${((1e6 * weight) / read).toFixed(0)}`);
    await writeFile(new URL(`../public/sample/${dialect}.tsv`, import.meta.url), rows.join('\n') + '\n');
    console.log(`${dialect}: ${rows.length} words for ${read} of ${running} running words (${((100 * read) / running).toFixed(1)} %)`);
  }
}
