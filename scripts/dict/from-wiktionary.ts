import { lower } from '../../src/lang/words.ts';
import { withoutStress } from '../../src/lang/dictionary.ts';
import { type Changes, toPhonemes, withStress } from './convert.ts';
import { type Dict, type Dictionaries, wordCounts } from './sources.ts';
import { carryOver, marked } from './spelling.ts';
import { type Entry, wiktionary } from './wiktionary.ts';

/** How a language is built from Wiktionary and a list of word counts. */
export interface Recipe {
  /** Its name in Wiktionary and its code in the word counts. */
  language: string;
  code: string;
  /** The words that count, in small letters. Others are names and foreign words. */
  letters: RegExp;
  /**
   * How well a pronunciation suits a dialect, by the tags of its accent or style: the lowest number wins, and null
   * rules it out. 0.5 is for those without a tag, which are for all.
   */
  dialects: Readonly<Record<string, (tags: readonly string[], ipa: string) => number | null>>;
  changes: Changes;
  /** Last touches that need the spelling or the whole word. Null leaves the word out. */
  finish?: (phonemes: string, word: string, dialect: string) => string | null;
  /** Reads a word by the rules of spelling, where they are regular enough. Gets forms with marks for the stress, if there are any. */
  read?: (form: string, dialect: string) => string | null;
  /** The letters for vowels, where the rules need a mark for the stress that inflected forms can take over from their word. */
  marks?: RegExp;
  /** Forms with a mark for a word that no entry has, given those of other words. */
  derive?: (word: string, formsOf: (word: string) => string[]) => string[];
  /** The word that one without a pronunciation sounds like, such as the singular of a French plural. */
  soundsLike?: (word: string) => string | null;
  /** Prefers the rules to Wiktionary, which then only tells which words there are. */
  rulesFirst?: boolean;
  /** Whether names are spelled as regularly as words, so that the rules may read them too. */
  readsNames?: boolean;
  /** Words with several readings, of which nearly always one is meant, and those that Wiktionary lacks. Divided by "|" if there are more. */
  usual?: Readonly<Record<string, string>>;
  /** How texts may write a word more simply than dictionaries: "еще" for "ещё". Where that is another word as well, that one counts. */
  alike?: (word: string) => string;
  /** Words that are taken in although the list of counts lacks them. */
  also?: RegExp;
  /** Words that are left out, such as abbreviations. */
  without?: readonly string[];
}

/** Rarer words are left out. They make up less than 1 % of running text. */
const MOST = 200_000;
/** Parts of words, letters and signs, whose names are no pronunciation of a word. */
const NO_WORDS = new Set(['character', 'letter', 'symbol', 'abbrev', 'prefix', 'suffix', 'infix', 'interfix', 'circumfix', 'punct', 'romanization', 'combining_form', 'phrase', 'proverb']);

/** Differences that hardly anyone hears or that speakers are not agreed about, so that either reading will do. */
const rough = (ipa: string): string => ipa.replaceAll(/[ ˌ]/g, '').replaceAll('j', 'i').replaceAll('w', 'u').replaceAll('ɛ', 'e').replaceAll('ɔ', 'o').replaceAll('z', 's').replaceAll('ː', '');

export async function fromWiktionary(recipe: Recipe): Promise<Dictionaries> {
  const { also, alike } = recipe;
  // The list has a Turkish "İ" as it is, so that "İyi" and "iyi" are two words, and "izmir" is none.
  const sums = new Map<string, number>();
  for (const [word, count] of await wordCounts(recipe.code)) {
    const small = lower(word, recipe.letters.source);
    sums.set(small, (sums.get(small) ?? 0) + count);
  }
  const listed = [...sums].sort((a, b) => b[1] - a[1]).slice(0, MOST);
  const wanted = new Set(listed.map(([word]) => word));
  const entries = await wiktionary(recipe.language, wanted, { alike, also });
  const more = also ? [...new Set(entries.flatMap(({ word, forms }) => [word, ...forms].map((form) => plain(form, recipe.letters))))].filter((word) => also.test(word) && !wanted.has(word)) : [];
  // The counts come from subtitles, which hardly ever have the cities and people that texts about a country are full of.
  const properNames = [...new Set(entries.flatMap(({ word, pos, ipa }) => (pos === 'name' && ipa.length > 0 ? [lower(word, recipe.letters.source)] : [])))].filter((word) => !wanted.has(word));
  const counts = [...listed, ...more.map((word) => [word, 1] as const), ...properNames.map((word) => [word, 0] as const)];
  const names = Object.keys(recipe.dialects);
  const dicts = Object.fromEntries(names.map((dialect) => [dialect, dictionary(recipe, dialect, entries, counts)]));
  return { dicts, counts };
}

function dictionary(recipe: Recipe, dialect: string, entries: readonly Entry[], counts: Dictionaries['counts']): Dict {
  const { letters, changes, finish, read, usual = {}, without = [] } = recipe;
  const rank = recipe.dialects[dialect]!;
  const small = (text: string): string => lower(text, letters.source);
  const complete = (phonemes: string | null, word: string): string | null => {
    const result = phonemes && (finish ? finish(phonemes, word, dialect) : phonemes);
    return result && withStress(result);
  };
  /** The pronunciations of each word: of words in small letters, and of names, which only count without the former. */
  const found = { small: new Map<string, string[]>(), capital: new Map<string, string[]>() };
  const forms = new Map<string, Set<string>>();
  const names: (readonly [plain: string, form: string])[] = [];
  for (const { word, pos, ipa, forms: inflected } of entries) {
    if (NO_WORDS.has(pos)) continue;
    const key = small(word);
    if (word === key || pos !== 'name') for (const form of [word, ...inflected]) add(forms, plain(form, letters), small(form));
    else if (recipe.readsNames) names.push(...[word, ...inflected].map((form) => [plain(form, letters), small(form)] as const));
    if (!letters.test(key)) continue;
    const best = ipa.flatMap(({ text, tags }) => {
      const cost = rank(tags, text);
      // What is written between slashes has fewer details that would get lost.
      return cost === null ? [] : [{ text, cost: cost + (text.startsWith('/') ? 0 : 0.1) }];
    }).sort((a, b) => a.cost - b.cost);
    for (const { text } of best) {
      const phonemes = complete(toPhonemes(text, changes), key);
      if (!phonemes) continue;
      const all = word === key ? found.small : found.capital;
      const known = all.get(key) ?? [];
      if (!known.includes(phonemes)) all.set(key, [...known, phonemes]);
      break;
    }
  }

  const { alike } = recipe;
  // A name with a pronunciation of its own is no simpler spelling of another word: "Киев" is not "киёв", a form of "кий".
  const own = new Set(found.capital.keys());
  const spreadAlike = (all: Map<string, unknown>): void => {
    if (alike) for (const [word, value] of [...all]) if (!all.has(alike(word)) && !own.has(alike(word))) all.set(alike(word), value);
  };
  spreadAlike(found.capital);

  // What Wiktionary says of a name comes first, as with the stress of "İstanbul".
  const unread = names.filter(([key]) => !forms.has(key) && !found.capital.has(key));
  for (const [key, form] of unread) add(forms, key, form);

  spreadAlike(found.small);
  spreadAlike(forms);

  if (recipe.marks && read) {
    const { marks } = recipe;
    for (const [word, all] of [...found.small, ...found.capital]) {
      for (const own of all) {
        const like = (alter: (ipa: string) => string) => (text: string): boolean => alter(complete(read(text, dialect), word) ?? '') === alter(own);
        const text = marked(word, marks, like((ipa) => ipa.replaceAll('z', 's'))) ?? marked(word, marks, like(rough));
        if (text) add(forms, word, text);
      }
    }
    for (const { word, pos, forms: inflected } of entries) {
      if (NO_WORDS.has(pos)) continue;
      for (const text of [...forms.get(small(word)) ?? []]) {
        for (const form of inflected) {
          const moved = isMarked(form) ? null : carryOver(text, form);
          if (moved) add(forms, small(form), moved);
        }
      }
    }
  }

  const dict: Dict = new Map();
  const report = { total: 0, known: 0, read: 0, open: 0, agree: 0, compared: 0, unclear: [] as string[], missing: [] as string[], differ: [] as string[] };
  for (const [word, count] of counts) {
    // The head of an elision, as in "l'eau", is known to the rules for the page.
    if (/['’]$/.test(word)) continue;
    report.total += count;
    if (without.includes(word) || !letters.test(word)) continue;
    // A name has no say where the same letters are a word.
    let own = found.small.get(word) ?? (read && forms.has(word) ? [] : found.capital.get(word)) ?? [];
    if (own.length === 0) own = found.small.get(recipe.soundsLike?.(word) ?? '') ?? [];
    // A form whose stress is known says more than the bare spelling.
    const written = [...forms.get(word) ?? []];
    const known = recipe.marks && written.some(isMarked) ? written.filter(isMarked) : written;
    const spelled = read ? [...new Set(known.flatMap((form) => complete(read(form, dialect), word) ?? []))] : [];
    // "Россия" also has an entry as a common noun, but one that tells nothing. Short ones are mostly abbreviations.
    if (word.length > 3 && own.length === 0 && spelled.length === 0) own = found.capital.get(word) ?? [];
    if (own.length > 0 && spelled.length > 0) {
      report.compared += count;
      if (own.some((one) => spelled.some((two) => withoutStress(rough(one)) === withoutStress(rough(two))))) report.agree += count;
      else report.differ.push(`${word} ${own[0]!.replaceAll(' ', '')} ${spelled[0]!.replaceAll(' ', '')}`);
    }
    if (own.length === 0 && spelled.length === 0) spelled.push(...(recipe.derive?.(word, (one) => [...forms.get(one) ?? []]) ?? []).flatMap((form) => complete(read!(form, dialect), word) ?? []));
    const [first, second] = recipe.rulesFirst ? [spelled, own] : [own, spelled];
    const chosen = Object.hasOwn(usual, word) ? usual[word]! : null;
    const all = chosen !== null ? chosen.split('|').map(withStress) : first.length > 0 ? first : second;
    if (all.length === 0) {
      report.missing.push(word);
      continue;
    }
    // Short words are listed with and without a stress, as they rarely have one in a sentence.
    const full = all.filter((one) => one.includes('ˈ') || !all.some((other) => other !== one && withoutStress(other) === one));
    const readings = full.filter((one, i) => full.findIndex((other) => rough(other) === rough(one)) === i);
    dict.set(word, readings);
    if (readings.length > 1) {
      report.unclear.push(`${word} ${readings.map((one) => one.replaceAll(' ', '')).join(' ')}`);
      report.open += count;
    }
    if (first.length === 0 && chosen === null) report.read += count;
    report.known += count;
  }
  // Names that the word list has too rarely or not at all.
  for (const [word, all] of Object.entries(usual)) if (!dict.has(word)) dict.set(word, all.split('|').map(withStress));
  const percent = (part: number, whole = report.total): string => `${((100 * part) / whole).toFixed(1)} %`;
  console.log(`${dialect}: ${dict.size} words, ${percent(report.known)} of running text, ${percent(report.read)} by the second source, ${percent(report.open)} with several readings`);
  if (report.compared) console.log(`  rules agree for ${percent(report.agree, report.compared)}; not for ${report.differ.slice(0, SHOWN).join(' | ')}`);
  console.log(`  unclear: ${report.unclear.slice(0, SHOWN).join(' | ')}\n  missing: ${report.missing.slice(0, SHOWN).join(' ')}`);
  return dict;
}

/** How many examples the build shows of what may need a look. */
const SHOWN = Number(process.env.SHOW ?? 12);

const isMarked = (text: string): boolean => /[\u0300\u0301]/.test(text.normalize('NFD'));

/** The spelling that texts have, for a form that dictionaries give with marks for the stress. */
function plain(form: string, letters: RegExp): string {
  const small = lower(form, letters.source);
  return letters.test(small) ? small : small.normalize('NFD').replaceAll(/[\u0300\u0301]/g, '').normalize('NFC');
}

function add(all: Map<string, Set<string>>, key: string, value: string): void {
  const list = all.get(key);
  if (list) list.add(value);
  else all.set(key, new Set([value]));
}
