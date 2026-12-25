// Builds public/dict/*.tsv from the upstream pronunciation dictionaries, and from a word list
// public/sample/*.tsv, which stands for running text when the popup estimates how much is respelled.
// Sources are pinned to a commit so that a rebuild gives the same files.
import { mkdir, writeFile } from 'node:fs/promises';
import { arpabetToIpa, americanToBritish, britfoneToIpa, withBothReadings } from './dict-convert.ts';

const CMUDICT = 'https://raw.githubusercontent.com/cmusphinx/cmudict/74790861f652b15e4ac49015a90074ad62a27690/cmudict.dict';
const BRITFONE = 'https://raw.githubusercontent.com/JoseLlarena/Britfone/1062be14adc96c358f2087ac5449d72130c7a6f4/britfone.main.3.0.1.csv';
const FREQUENCIES = 'https://raw.githubusercontent.com/hermitdave/FrequencyWords/072bbed282316a23651aa7068c7173aa7898cf80/content/2018/en/en_50k.txt';

type Dict = Map<string, string[]>;

async function download(url: string): Promise<string[]> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} for ${url}`);
  return (await res.text()).split(/\r?\n/).filter(Boolean);
}

function add(dict: Dict, key: string, ipa: string): void {
  const word = key.replace(/\(\d+\)$/, '').toLowerCase();
  if (!/^[a-z]+(?:'[a-z]+)*$/.test(word)) return;
  const list = dict.get(word) ?? [];
  if (!list.includes(ipa)) list.push(ipa);
  dict.set(word, list);
}

const us: Dict = new Map();
for (const line of await download(CMUDICT)) {
  const [key, ...phones] = line.split('#')[0]!.trim().split(/\s+/);
  add(us, key!, arpabetToIpa(phones));
}

const native: Dict = new Map();
for (const line of await download(BRITFONE)) {
  const cut = line.indexOf(', ');
  add(native, line.slice(0, cut), britfoneToIpa(line.slice(cut + 2).trim().split(/\s+/)));
}

const gb: Dict = new Map(native);
for (const [word, list] of us) {
  if (!gb.has(word)) gb.set(word, [...new Set(list.map(americanToBritish))]);
}

// Dictionaries often list the weak form of a function word first ("you" as "yə").
// Learners need the full one; only articles are hardly ever said that way.
const ARTICLES = new Set(['a', 'an', 'the']);
for (const dict of [us, gb]) {
  for (const [word, list] of dict) {
    if (ARTICLES.has(word)) continue;
    const ordered = [...list.filter((ipa) => ipa.includes('ˈ')), ...list.filter((ipa) => !ipa.includes('ˈ'))];
    dict.set(word, withBothReadings(word, ordered));
  }
}

for (const [name, dict] of [['en-us', us], ['en-gb', gb]] as const) {
  const body = [...dict]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([word, list]) => `${word}\t${list.join('|')}`)
    .join('\n');
  await writeFile(new URL(`../public/dict/${name}.tsv`, import.meta.url), body + '\n');
  console.log(`${name}: ${dict.size} words`);
}
console.log(`en-gb: ${native.size} native, the rest derived from en-us`);

// The most frequent words as they are, then evenly spaced picks that stand for the words around them.
const HEAD = 500;
const PICKS = 500;
// The list splits "don't" into "don" and "'t". The other halves, such as "can" and "won", are words too.
const HALVES = new Set(['ain', 'aren', 'couldn', 'didn', 'doesn', 'don', 'hadn', 'hasn', 'isn', 'shouldn', 'wasn', 'weren', 'wouldn']);
const counts = (await download(FREQUENCIES))
  .map((line) => line.split(' '))
  .map(([word, count]) => [HALVES.has(word!) ? `${word}'t` : word!, Number(count)] as const);
await mkdir(new URL('../public/sample/', import.meta.url), { recursive: true });

for (const [name, dict] of [['en-us', us], ['en-gb', gb]] as const) {
  const words = counts.filter(([word]) => dict.has(word));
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
