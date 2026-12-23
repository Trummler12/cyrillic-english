// Builds public/dict/*.tsv from the upstream pronunciation dictionaries.
// Sources are pinned to a commit so that a rebuild gives the same files.
import { writeFile } from 'node:fs/promises';
import { arpabetToIpa, americanToBritish, britfoneToIpa } from './dict-convert.ts';

const CMUDICT = 'https://raw.githubusercontent.com/cmusphinx/cmudict/74790861f652b15e4ac49015a90074ad62a27690/cmudict.dict';
const BRITFONE = 'https://raw.githubusercontent.com/JoseLlarena/Britfone/1062be14adc96c358f2087ac5449d72130c7a6f4/britfone.main.3.0.1.csv';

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
    dict.set(word, [...list.filter((ipa) => ipa.includes('ˈ')), ...list.filter((ipa) => !ipa.includes('ˈ'))]);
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
