// Builds public/dict/*.tsv from the upstream pronunciation dictionaries, and from a word list
// public/sample/*.tsv, which stands for running text when the popup estimates how much is respelled.
// Sources are pinned to a commit so that a rebuild gives the same files.
import { mkdir, writeFile } from 'node:fs/promises';
import { arpabetToIpa, americanToBritish, britfoneToIpa, isSpelledOut, withBothReadings, withEvenEnding } from './dict-convert.ts';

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

const unstressed = (ipa: string): string => ipa.replace(/[ˈˌ]/g, '');

const us: Dict = new Map();
for (const line of await download(CMUDICT)) {
  const [key, ...phones] = line.split('#')[0]!.trim().split(/\s+/);
  add(us, key!, arpabetToIpa(phones));
}

// Abbreviations that are read in full, but have the sound of the short form or of another word here.
// "Id" is one of Freud's terms in the source, and nearly always a user's on the web.
// Those that are words themselves, such as "sat" and "no", are told by the period in the text.
const dropped = new Set(['st', 'gen', 'sen', 'maj', 'jun', 'sep', 'sept', 'oct', 'nov', 'dec', 'mon', 'tue', 'thur', 'rev', 'gov', 'ave', 'id']);
// "Drive" comes first in the source.
us.get('dr')!.reverse();

// A word in capitals is left alone, as it may be spelled out ("PM"), so "pm" should be too. If a
// word sounds the same that is not spelled out, it has become a word of its own: "ok" and "okay".
const ownSounds = new Set([...us].flatMap(([word, list]) => list.filter((ipa) => !isSpelledOut(word, ipa)).map(unstressed)));
for (const [word, list] of us) {
  const spelled = list.filter((ipa) => isSpelledOut(word, ipa) && !ownSounds.has(unstressed(ipa)));
  if (spelled.length === 0) continue;
  // What is left can be the long form of the abbreviation, such as "television".
  const words = list.filter((ipa) => !spelled.includes(ipa) && (spelled[0] !== list[0] || ipa.split(' ').length <= word.length + 1));
  if (words.length > 0) us.set(word, words);
  else dropped.add(word);
}

const native: Dict = new Map();
for (const line of await download(BRITFONE)) {
  const cut = line.indexOf(', ');
  add(native, line.slice(0, cut), britfoneToIpa(line.slice(cut + 2).trim().split(/\s+/)));
}

for (const dict of [us, native]) for (const word of dropped) dict.delete(word);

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
    dict.set(word, withBothReadings(word, [...new Set(ordered.map((ipa) => withEvenEnding(word, ipa)))]));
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
// With 500, what a rare letter is worth changed noticeably when other words got picked.
const PICKS = 1500;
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
