// Writes docs/contributing/names.md: how close the spellings of English names come to the usual ones in each script.
// A change to a script or to the sounds should not make them worse without a reason. `npm run rate:names`
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { packFor } from '../src/engine/packs/index.ts';
import { createTransliterator } from '../src/engine/transliterate.ts';
import { parseDictionary } from '../src/lang/dictionary.ts';
import type { ScriptVariant } from '../src/shared/catalog.ts';

/** What is asked of Wikidata, by kind of name. */
const SETS: Readonly<Record<string, string>> = {
  given: '?i wdt:P31 ?c . VALUES ?c { wd:Q12308941 wd:Q11879590 wd:Q3409032 } ?i wdt:P407 wd:Q1860 .',
  family: '?i wdt:P31 wd:Q101352 ; wdt:P407 wd:Q1860 .',
  us: '?i wdt:P31 wd:Q1093829 .',
  usbig: '?i wdt:P31 wd:Q1549591 ; wdt:P17 wd:Q30 .',
  uk: '?i wdt:P31 ?c ; wdt:P17 wd:Q145 . VALUES ?c { wd:Q3957 wd:Q515 wd:Q18511725 }',
};
/** The languages whose names are compared, and the letters of a name in the script itself. Of the others there are too few. */
const LANGUAGES: Readonly<Record<string, readonly [ScriptVariant, RegExp]>> = {
  ru: ['cyrillic-russian', /^[а-яё]+$/], uk: ['cyrillic-ukrainian', /^[а-яіїєґ’]+$/], bg: ['cyrillic-bulgarian', /^[а-я]+$/], sr: ['cyrillic-serbian', /^[а-яђјљњћџ]+$/], mk: ['cyrillic-macedonian', /^[а-яѓѕјљњќџ]+$/],
  be: ['cyrillic-belarusian', /^[а-зй-шыьэюяёіў’]+$/],
  hy: ['armenian-eastern', /^\p{Script=Armenian}+$/u], ka: ['georgian-mkhedruli', /^\p{Script=Georgian}+$/u], el: ['greek-modern', /^\p{Script=Greek}+$/u],
  hi: ['devanagari-hindi', /^\p{Script=Devanagari}+$/u], bn: ['bengali-standard', /^\p{Script=Bengali}+$/u], gu: ['gujarati-standard', /^\p{Script=Gujarati}+$/u], te: ['telugu-standard', /^\p{Script=Telugu}+$/u],
  kn: ['kannada-standard', /^\p{Script=Kannada}+$/u], ml: ['malayalam-standard', /^\p{Script=Malayalam}+$/u], si: ['sinhala-standard', /^\p{Script=Sinhala}+$/u], th: ['thai-standard', /^\p{Script=Thai}+$/u],
  ko: ['hangul-korean', /^\p{Script=Hangul}+$/u], ja: ['kana-katakana', /^[ァ-ー]+$/u],
};
/** The service does not answer in time for all languages at once. */
const PARTS = ['ru uk bg sr mk kk ky mn hy ka el', 'hi gu pa kn te ml bn si th lo km ko ja', 'be tg'];
const cache = new URL('../node_modules/.cache/cyrillic-english/names/', import.meta.url);

/** Lines such as `"Adam"@en	"Адам"@ru`. */
async function labels(set: string, part: number): Promise<string[]> {
  const file = new URL(`${set}-${part}.tsv`, cache);
  if (!existsSync(file)) {
    const wanted = PARTS[part]!.split(' ').map((one) => `"${one}"`).join(',');
    const query = `SELECT ?en ?l WHERE { ${SETS[set]} ?i rdfs:label ?en . FILTER(lang(?en)="en") ?i rdfs:label ?l . FILTER(lang(?l) IN (${wanted})) }`;
    const res = await fetch('https://query.wikidata.org/sparql', {
      method: 'POST', body: new URLSearchParams({ query }), headers: { 'Accept': 'text/tab-separated-values', 'User-Agent': 'name-spelling-research/1.0' },
    });
    if (!res.ok) throw new Error(`${res.status} for the names of ${set}`);
    await mkdir(cache, { recursive: true });
    await writeFile(file, await res.text());
  }
  return (await readFile(file, 'utf8')).split(/\r?\n/).slice(1);
}

/** Leaves out what is not part of the spelling: marks for the stress, and joiners that only change the looks. */
const plain = (text: string): string => text.toLowerCase().normalize('NFD').replaceAll('\u0301', '').normalize('NFC').replaceAll(/[\u200c\u200d]/g, '').replaceAll(/['ʼ]/g, '’');

/** How many letters have to be changed, added or left out. */
function changes(from: readonly string[], to: readonly string[]): number {
  let row = Array.from({ length: to.length + 1 }, (_, i) => i);
  from.forEach((one, i) => {
    const next = [i + 1];
    to.forEach((other, j) => next.push(Math.min(row[j + 1]! + 1, next[j]! + 1, row[j]! + (one === other ? 0 : 1))));
    row = next;
  });
  return row[to.length]!;
}

/** The usual spellings of each name, by language. */
const usual = new Map(Object.keys(LANGUAGES).map((language) => [language, new Map<string, Set<string>>()]));
// One after the other, as the service asks for.
for (const set of Object.keys(SETS)) {
  for (const part of PARTS.keys()) {
    for (const line of await labels(set, part)) {
      const [, name, label, language] = /^"(.+)"@en\t"(.+)"@(\w+)/.exec(line) ?? [];
      if (!name || !label || !language || !LANGUAGES[language] || !/^[a-z]{3,}$/i.test(name)) continue;
      const spelling = plain(label.replace(/[(,].*/, '').trim());
      if (!LANGUAGES[language][1].test(spelling.replaceAll('\u0300', ''))) continue;
      const all = usual.get(language)!;
      all.set(name.toLowerCase(), (all.get(name.toLowerCase()) ?? new Set()).add(spelling));
    }
  }
}

const dictionary = parseDictionary(await readFile(new URL('../public/dict/en-us.tsv', import.meta.url), 'utf8'));
const rows = [...usual].map(([language, names]) => {
  const [variant] = LANGUAGES[language]!;
  const spell = createTransliterator(packFor(variant, 'en-us'));
  // A block of Korean has up to three letters.
  const letters = (text: string): string[] => [...(language === 'ko' ? text.normalize('NFD') : text)];
  let [count, same, share] = [0, 0, 0];
  for (const [name, spellings] of names) {
    const ipa = dictionary.get(name);
    if (!ipa) continue;
    // The nearest one of all that are usual, by any pronunciation the name has.
    const errors = ipa.replaceAll('^', '').split('|').flatMap((one) => {
      const text = spell(one)?.text;
      return text ? [...spellings].map((spelling) => changes(letters(plain(text)), letters(spelling)) / letters(spelling).length) : [];
    });
    if (errors.length === 0) continue;
    const least = Math.min(...errors);
    count++;
    share += least;
    if (least === 0) same++;
  }
  return { variant, count, same: same / count, wrong: share / count };
}).sort((a, b) => a.wrong - b.wrong);

const table = rows.map(({ variant, count, same, wrong }) => `| ${variant} | ${count} | ${(100 * same).toFixed(0)} % | ${(100 * wrong).toFixed(1)} |`).join('\n');
await writeFile(new URL('../docs/contributing/names.md', import.meta.url), `# Spelling of names

How close the spellings of English names come to those that are usual in each script. Written by \`npm run rate:names\`, from first names, last names and towns in [Wikidata](https://www.wikidata.org) (CC0) and their American pronunciations.

- **The same:** names that are spelled exactly as usual
- **Letters wrong:** letters that would have to be changed, added or left out, for each 100 letters

Names have traditions and follow the English spelling more than other words do, so 100 % is not the aim. The figures are there to compare a change with what was before: they should not get worse without a reason. Kazakh and Kyrgyz mostly have the spellings of Russian, and there are too few names in Mongolian, Punjabi, Khmer and Lao.

| Script | Names | The same | Letters wrong |
|---|---|---|---|
${table}
`);
console.log(table);
