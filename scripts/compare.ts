// Lists what a change does to the spellings of running text: `npm run compare -- <commit>`, followed by scripts, languages
// or variants to limit it to those, and by `--all` to list every word instead of the most frequent ones.
// The words are those of the sample. Of each pair, it is enough to look through the ones listed.
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { type Dialect, LANGUAGES, SCRIPTS, type ScriptVariant } from '../src/shared/catalog.ts';

const LISTED = 20;
/** Stands for a word that is not in the dictionary, or that the script cannot spell. */
const NONE = '–';

interface Change {
  word: string;
  from: string;
  to: string;
  /** Occurrences per million. */
  weight: number;
  /** Whether it shows with the minimum that a pair starts with, before and after. */
  shown: [before: boolean, after: boolean];
}
interface Pair {
  dialect: Dialect;
  variant: ScriptVariant;
  starts: [before: number, after: number];
  total: number;
  changes: Change[];
}
interface Job {
  before: string;
  variants: ScriptVariant[];
  dialects: Dialect[];
}

/** The engine and the words of one state of the repository. */
async function stateOf(root: string) {
  const load = <T>(path: string): Promise<T> => import(new URL(path, root).href) as Promise<T>;
  const { packFor } = await load<typeof import('../src/engine/packs/index.ts')>('src/engine/packs/index.ts');
  const { createTransliterator } = await load<typeof import('../src/engine/transliterate.ts')>('src/engine/transliterate.ts');
  const { parseDictionary } = await load<typeof import('../src/lang/dictionary.ts')>('src/lang/dictionary.ts');
  const { defaultMatchOf, LANGUAGES } = await load<typeof import('../src/shared/catalog.ts')>('src/shared/catalog.ts');
  const dictionaries = new Map<Dialect, Promise<Map<string, string>>>();
  const known = new Set(Object.values(LANGUAGES).flat());
  return {
    start: defaultMatchOf,
    dictionary: (dialect: Dialect): Promise<Map<string, string>> | null => {
      if (!known.has(dialect)) return null;
      if (!dictionaries.has(dialect)) dictionaries.set(dialect, readFile(new URL(`public/dict/${dialect}.tsv`, root), 'utf8').then(parseDictionary));
      return dictionaries.get(dialect)!;
    },
    pack: packFor,
    spellerOf: createTransliterator,
    /** What spells the words besides the packs. */
    engine: (await Promise.all(['phonemes', 'phonetics', 'transliterate'].map((name) => readFile(new URL(`src/engine/${name}.ts`, root), 'utf8')))).join('\n').replaceAll('\r\n', '\n'),
  };
}

const HERE = new URL('../', import.meta.url).href;

async function compare({ before, variants, dialects }: Job): Promise<Pair[]> {
  const [old, now] = await Promise.all([stateOf(before), stateOf(HERE)]);
  const pairs: Pair[] = [];
  for (const dialect of dialects) {
    const [oldWords, words] = await Promise.all([old.dictionary(dialect), now.dictionary(dialect)]);
    // A language that is new has nothing to be compared with.
    if (!oldWords || !words) continue;
    const sample = (await readFile(new URL(`public/sample/${dialect}.tsv`, HERE), 'utf8')).trim().split('\n').map((line) => line.split('\t'));
    const readings = sample.map(([word = '', , weight]) => {
      const [from, to] = [oldWords, words].map((all) => all.get(word)?.split('|')[0]!.replace('^', ''));
      return { word, from, to, weight: Number(weight) };
    });
    const total = readings.reduce((sum, { weight }) => sum + weight, 0);
    const sameWords = readings.every(({ from, to }) => from === to);
    for (const variant of variants) {
      const starts: Pair['starts'] = [old.start(dialect, variant), now.start(dialect, variant)];
      const changes: Change[] = [];
      const [oldPack, pack] = [old.pack(variant, dialect), now.pack(variant, dialect)];
      // Spelling the words takes time, so it is only done where something can be different.
      if (sameWords && old.engine === now.engine && JSON.stringify(oldPack) === JSON.stringify(pack)) {
        pairs.push({ dialect, variant, starts, total, changes });
        continue;
      }
      const [spellOld, spell] = [old.spellerOf(oldPack), now.spellerOf(pack)];
      for (const { word, from, to, weight } of readings) {
        const [was, is] = [from ? spellOld(from) : null, to ? spell(to) : null];
        const shown: Change['shown'] = [was !== null && was.match * 100 >= starts[0], is !== null && is.match * 100 >= starts[1]];
        // The same letters can still come to show or to be hidden, by a new match or a new start.
        if (was?.text === is?.text && shown[0] === shown[1]) continue;
        changes.push({ word, from: was?.text ?? NONE, to: is?.text ?? NONE, weight, shown });
      }
      pairs.push({ dialect, variant, starts, total, changes });
    }
  }
  return pairs;
}

if (isMainThread) {
  const [commit, ...rest] = process.argv.slice(2);
  if (!commit) throw new Error('Which commit to compare with? npm run compare -- main');
  const all = rest.includes('--all');
  const named = rest.filter((one) => one !== '--all');
  /** All variants of what is named, or everything if nothing of this kind is. */
  const chosen = <T extends string>(groups: Readonly<Record<string, readonly T[]>>): T[] => {
    const wanted = Object.entries(groups).flatMap(([id, variants]) => variants.filter((variant) => named.includes(id) || named.includes(variant)));
    return wanted.length > 0 ? wanted : Object.values(groups).flat();
  };
  const known = [LANGUAGES, SCRIPTS].flatMap((groups) => Object.entries(groups).flat(2)) as string[];
  const unknown = named.filter((one) => !known.includes(one));
  if (unknown.length > 0) throw new Error(`Not in the catalog: ${unknown.join(', ')}`);

  const folder = await mkdtemp(join(tmpdir(), 'compare-'));
  try {
    const archive = execFileSync('git', ['archive', commit, 'src', 'public/dict', 'package.json'], { cwd: new URL(HERE), maxBuffer: 2 ** 30 });
    // Without a drive in the path, which some versions of tar take for the name of another machine.
    execFileSync('tar', ['-x', '-f', '-'], { cwd: folder, input: archive });
    const before = `${pathToFileURL(folder).href}/`;
    const [variants, dialects] = [chosen(SCRIPTS), chosen(LANGUAGES)];
    // Half of the machine stays free for other work.
    const count = Math.min(variants.length, Math.max(1, Math.floor(availableParallelism() / 2)));
    const pairs = (await Promise.all(Array.from({ length: count }, (_, first) => new Promise<Pair[]>((resolve, reject) => {
      const job: Job = { before, dialects, variants: variants.filter((_, i) => i % count === first) };
      new Worker(new URL(import.meta.url), { workerData: job }).on('message', resolve).on('error', reject);
    })))).flat();
    const percent = (part: number, of: number): string => `${(100 * part / of).toFixed(1)} %`;
    let same = 0;
    for (const { dialect, variant, starts, total, changes } of pairs.sort((a, b) => variants.indexOf(a.variant) - variants.indexOf(b.variant))) {
      if (changes.length === 0 && starts[0] === starts[1]) {
        same++;
        continue;
      }
      const sum = (some: readonly Change[]): number => some.reduce((result, { weight }) => result + weight, 0);
      const visible = ({ shown }: Change): boolean => shown[0] || shown[1];
      const respelled = changes.filter(({ from, to }) => from !== to);
      const appear = changes.filter(({ shown }) => !shown[0] && shown[1]);
      const vanish = changes.filter(({ shown }) => shown[0] && !shown[1]);
      const list = (some: Change[], text: (one: Change) => string): string =>
        some.sort((a, b) => Number(visible(b)) - Number(visible(a)) || b.weight - a.weight).slice(0, all ? undefined : LISTED).map(text).join(', ');
      console.log(`\n${variant} for ${dialect}: ${percent(sum(respelled), total)} of running text changes, ${percent(sum(respelled.filter(visible)), total)} visibly; ${percent(sum(appear), total)} comes to show, ${percent(sum(vanish), total)} no longer does; starts at ${starts[0] === starts[1] ? `${starts[0]} % as before` : `${starts[1]} % instead of ${starts[0]} %`}`);
      if (respelled.length > 0) console.log(`  ${list(respelled, (one) => `${one.word}: ${one.from} => ${one.to}${visible(one) ? '' : ' (hidden)'}`)}`);
      const alike = (some: Change[]): Change[] => some.filter(({ from, to }) => from === to);
      if (alike(appear).length > 0) console.log(`  Come to show: ${list(alike(appear), ({ word, to }) => `${word} ${to}`)}`);
      if (alike(vanish).length > 0) console.log(`  No longer show: ${list(alike(vanish), ({ word, from }) => `${word} ${from}`)}`);
    }
    console.log(`\n${same} of ${pairs.length} pairs are as before.`);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
} else {
  parentPort!.postMessage(await compare(workerData as Job));
}
